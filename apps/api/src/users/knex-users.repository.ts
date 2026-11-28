import { Injectable } from '@nestjs/common';
import { BLOCK_REASON_PROVISIONAL_EXPIRED } from '../auth/provisional-password.js';
import { fromDbDateTime, toDbDateTime } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import type { PasswordHash } from '../auth/password-hasher.js';
import type { Role } from './roles.js';
import {
  type NewUser,
  type UserCredentials,
  type UserFilter,
  type UserPatch,
  type UserRecord,
  UsersRepository,
} from './users.repository.js';

type UserRow = {
  cdUsuario: number;
  dsUsuario: string;
  dsNombre: string;
  dsApellido: string;
  dsEmail: string | null;
  dsRol: Role;
  snActivo: number;
  snCambiaClave: number;
  feClaveVence: string | null;
  dsMotivoBloqueo: string | null;
  nuIntentosFallidos: number;
  feBloqueoHasta: string | null;
  feUltimoIngreso: string | null;
  feAlta: string;
  cdProfesor: number | null;
  cdAlumno: number | null;
  dsClaveHash?: string;
  dsClaveSalt?: string;
  nuClaveIteraciones?: number;
};

@Injectable()
export class KnexUsersRepository extends UsersRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async findById(id: number): Promise<UserRecord | null> {
    const row = await this.baseQuery().where('u.cdUsuario', id).first();
    return row ? toRecord(row) : null;
  }

  async findCredentialsByUsername(username: string): Promise<UserCredentials | null> {
    const row = await this.baseQuery()
      .where('u.dsUsuario', username)
      .select('u.dsClaveHash', 'u.dsClaveSalt', 'u.nuClaveIteraciones')
      .first();
    if (!row) return null;
    return {
      ...toRecord(row),
      password: { hash: row.dsClaveHash!, salt: row.dsClaveSalt!, iterations: row.nuClaveIteraciones! },
    };
  }

  async findByIdentifier(identifier: string): Promise<UserRecord[]> {
    const rows = await this.baseQuery().where((builder) => builder.where('u.dsUsuario', identifier).orWhere('u.dsEmail', identifier));
    return rows.map(toRecord);
  }

  async usernameExists(username: string): Promise<boolean> {
    const row = await this.connection.current()('TD_USUARIOS').where({ dsUsuario: username }).first('cdUsuario');
    return row !== undefined;
  }

  async list(filter: UserFilter = {}): Promise<UserRecord[]> {
    const query = this.baseQuery().orderBy('u.dsApellido').orderBy('u.dsNombre');
    if (filter.roles) query.whereIn('r.dsCodigo', [...filter.roles]);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('u.dsUsuario', 'like', term)
          .orWhere('u.dsNombre', 'like', term)
          .orWhere('u.dsApellido', 'like', term)
          .orWhere('u.dsEmail', 'like', term),
      );
    }
    return (await query).map(toRecord);
  }

  async create(user: NewUser): Promise<number> {
    const role = await this.connection.current()('TD_ROLES').where({ dsCodigo: user.role }).first('cdRol');
    const [id] = await this.connection.current()('TD_USUARIOS').insert({
      dsUsuario: user.username,
      dsNombre: user.nombre,
      dsApellido: user.apellido,
      dsEmail: user.email,
      cdRol: role.cdRol,
      dsClaveHash: user.password.hash,
      dsClaveSalt: user.password.salt,
      nuClaveIteraciones: user.password.iterations,
      snCambiaClave: user.mustChangePassword ? 1 : 0,
      feClaveVence: user.provisionalDeadline ? toDbDateTime(user.provisionalDeadline) : null,
    });
    return id;
  }

  async update(id: number, patch: UserPatch): Promise<void> {
    const changes: Record<string, unknown> = {};
    if (patch.nombre !== undefined) changes.dsNombre = patch.nombre;
    if (patch.apellido !== undefined) changes.dsApellido = patch.apellido;
    if (patch.email !== undefined) changes.dsEmail = patch.email;
    if (patch.active !== undefined) {
      changes.snActivo = patch.active ? 1 : 0;
      // Un alta o baja manual reemplaza cualquier bloqueo automático previo.
      changes.dsMotivoBloqueo = null;
    }
    if (Object.keys(changes).length === 0) return;
    await this.connection.current()('TD_USUARIOS').where({ cdUsuario: id }).update(changes);
    // El legajo del profesor sigue al estado de su usuario.
    if (patch.active !== undefined) {
      await this.connection.current()('TD_PROFESORES').where({ cdUsuario: id }).update({ snActivo: patch.active ? 1 : 0 });
    }
  }

  async setPassword(id: number, password: PasswordHash, mustChangePassword: boolean, deadline: Date | null): Promise<void> {
    const db = this.connection.current();
    const blockedByDeadline = `dsMotivoBloqueo = '${BLOCK_REASON_PROVISIONAL_EXPIRED}'`;
    await db('TD_USUARIOS')
      .where({ cdUsuario: id })
      .update({
        dsClaveHash: password.hash,
        dsClaveSalt: password.salt,
        nuClaveIteraciones: password.iterations,
        snCambiaClave: mustChangePassword ? 1 : 0,
        feClaveVence: deadline ? toDbDateTime(deadline) : null,
        nuIntentosFallidos: 0,
        feBloqueoHasta: null,
        snActivo: db.raw(`CASE WHEN ${blockedByDeadline} THEN 1 ELSE snActivo END`),
        dsMotivoBloqueo: db.raw(`CASE WHEN ${blockedByDeadline} THEN NULL ELSE dsMotivoBloqueo END`),
      });
  }

  async blockForExpiredPassword(id: number): Promise<void> {
    await this.connection.current()('TD_USUARIOS').where({ cdUsuario: id }).update({ snActivo: 0, dsMotivoBloqueo: BLOCK_REASON_PROVISIONAL_EXPIRED });
  }

  async blockAllExpired(now: Date): Promise<number> {
    return this.connection
      .current()('TD_USUARIOS')
      .where({ snCambiaClave: 1, snActivo: 1 })
      .whereNotNull('feClaveVence')
      .where('feClaveVence', '<=', toDbDateTime(now))
      .update({ snActivo: 0, dsMotivoBloqueo: BLOCK_REASON_PROVISIONAL_EXPIRED });
  }

  async registerLoginFailure(id: number, lockedUntil: Date | null): Promise<void> {
    const query = this.connection.current()('TD_USUARIOS').where({ cdUsuario: id });
    await query.update({
      nuIntentosFallidos: lockedUntil ? 0 : this.connection.current().raw('nuIntentosFallidos + 1'),
      feBloqueoHasta: lockedUntil ? toDbDateTime(lockedUntil) : null,
    });
  }

  async registerLoginSuccess(id: number, at: Date): Promise<void> {
    await this.connection.current()('TD_USUARIOS').where({ cdUsuario: id }).update({
      nuIntentosFallidos: 0,
      feBloqueoHasta: null,
      feUltimoIngreso: toDbDateTime(at),
    });
  }

  private baseQuery() {
    return this.connection
      .current()('TD_USUARIOS as u')
      .join('TD_ROLES as r', 'r.cdRol', 'u.cdRol')
      .leftJoin('TD_PROFESORES as p', 'p.cdUsuario', 'u.cdUsuario')
      .leftJoin('TD_ALUMNOS as a', 'a.cdUsuario', 'u.cdUsuario')
      .select<UserRow[]>(
        'u.cdUsuario',
        'u.dsUsuario',
        'u.dsNombre',
        'u.dsApellido',
        'u.dsEmail',
        'r.dsCodigo as dsRol',
        'u.snActivo',
        'u.snCambiaClave',
        'u.feClaveVence',
        'u.dsMotivoBloqueo',
        'u.nuIntentosFallidos',
        'u.feBloqueoHasta',
        'u.feUltimoIngreso',
        'u.feAlta',
        'p.cdProfesor',
        'a.cdAlumno',
      );
  }
}

function toRecord(row: UserRow): UserRecord {
  return {
    id: row.cdUsuario,
    username: row.dsUsuario,
    nombre: row.dsNombre,
    apellido: row.dsApellido,
    email: row.dsEmail,
    role: row.dsRol,
    active: row.snActivo === 1,
    mustChangePassword: row.snCambiaClave === 1,
    provisionalDeadline: fromDbDateTime(row.feClaveVence),
    blockReason: row.dsMotivoBloqueo,
    failedAttempts: row.nuIntentosFallidos,
    lockedUntil: fromDbDateTime(row.feBloqueoHasta),
    lastLoginAt: fromDbDateTime(row.feUltimoIngreso),
    createdAt: fromDbDateTime(row.feAlta)!,
    profesorId: row.cdProfesor,
    alumnoId: row.cdAlumno,
  };
}
