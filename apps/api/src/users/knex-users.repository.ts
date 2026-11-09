import { Injectable } from '@nestjs/common';
import { fromDbDateTime, toDbDateTime } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import type { PasswordHash } from '../auth/password-hasher.js';
import type { Role } from './roles.js';
import {
  type NewUser,
  type UserCredentials,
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

  async usernameExists(username: string): Promise<boolean> {
    const row = await this.connection.current()('TD_USUARIOS').where({ dsUsuario: username }).first('cdUsuario');
    return row !== undefined;
  }

  async list(roles?: readonly Role[]): Promise<UserRecord[]> {
    const query = this.baseQuery().orderBy('u.dsApellido').orderBy('u.dsNombre');
    if (roles) query.whereIn('r.dsCodigo', [...roles]);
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
    });
    return id;
  }

  async update(id: number, patch: UserPatch): Promise<void> {
    const changes: Record<string, unknown> = {};
    if (patch.nombre !== undefined) changes.dsNombre = patch.nombre;
    if (patch.apellido !== undefined) changes.dsApellido = patch.apellido;
    if (patch.email !== undefined) changes.dsEmail = patch.email;
    if (patch.active !== undefined) changes.snActivo = patch.active ? 1 : 0;
    if (Object.keys(changes).length === 0) return;
    await this.connection.current()('TD_USUARIOS').where({ cdUsuario: id }).update(changes);
  }

  async setPassword(id: number, password: PasswordHash, mustChangePassword: boolean): Promise<void> {
    await this.connection.current()('TD_USUARIOS').where({ cdUsuario: id }).update({
      dsClaveHash: password.hash,
      dsClaveSalt: password.salt,
      nuClaveIteraciones: password.iterations,
      snCambiaClave: mustChangePassword ? 1 : 0,
      nuIntentosFallidos: 0,
      feBloqueoHasta: null,
    });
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
    failedAttempts: row.nuIntentosFallidos,
    lockedUntil: fromDbDateTime(row.feBloqueoHasta),
    lastLoginAt: fromDbDateTime(row.feUltimoIngreso),
    createdAt: fromDbDateTime(row.feAlta)!,
    profesorId: row.cdProfesor,
    alumnoId: row.cdAlumno,
  };
}
