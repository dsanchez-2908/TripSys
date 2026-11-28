import { Injectable } from '@nestjs/common';
import { fromDbDateTime, toDbDateTime } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import {
  type AccessRequest,
  type NewAccessRequest,
  type RecoveryTokenRecord,
  RecoveryRepository,
} from './recovery.repository.js';

type AccessRow = {
  cdSolicitudAcceso: number;
  dsNombre: string;
  dsContacto: string;
  dsIdentificador: string | null;
  dsMensaje: string | null;
  dsEstado: 'PENDIENTE' | 'ATENDIDA';
  cdUsuarioObjetivo: number | null;
  dsUsuarioObjetivo: string | null;
  dsAtiende: string | null;
  feAtencion: string | null;
  dsObservacion: string | null;
  feAlta: string;
};

@Injectable()
export class KnexRecoveryRepository extends RecoveryRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async createToken(userId: number, tokenHash: string, expiresAt: Date, createdAt: Date): Promise<void> {
    await this.connection
      .current()('TD_RECUPERACIONES')
      .insert({ cdUsuario: userId, dsTokenHash: tokenHash, feVence: toDbDateTime(expiresAt), feAlta: toDbDateTime(createdAt) });
  }

  async lastTokenAt(userId: number): Promise<Date | null> {
    const row = await this.connection.current()('TD_RECUPERACIONES').where({ cdUsuario: userId }).max('feAlta as last').first();
    return fromDbDateTime(row?.last ? String(row.last) : null);
  }

  async findToken(tokenHash: string): Promise<RecoveryTokenRecord | null> {
    const row = await this.connection.current()('TD_RECUPERACIONES').where({ dsTokenHash: tokenHash }).first();
    if (!row) return null;
    return { id: row.cdRecuperacion, userId: row.cdUsuario, expiresAt: fromDbDateTime(row.feVence)!, usedAt: fromDbDateTime(row.feUso) };
  }

  async markUsed(userId: number, at: Date): Promise<void> {
    await this.connection.current()('TD_RECUPERACIONES').where({ cdUsuario: userId }).whereNull('feUso').update({ feUso: toDbDateTime(at) });
  }

  async createAccessRequest(request: NewAccessRequest): Promise<number> {
    const [id] = await this.connection.current()('TD_SOLICITUDES_ACCESO').insert({
      dsNombre: request.nombre,
      dsContacto: request.contacto,
      dsIdentificador: request.identificador,
      dsMensaje: request.mensaje,
    });
    return id;
  }

  async listAccessRequests(estado?: 'PENDIENTE' | 'ATENDIDA'): Promise<AccessRequest[]> {
    const query = this.baseQuery().orderBy('s.feAlta', 'desc');
    if (estado) query.where('s.dsEstado', estado);
    return (await query).map(toRequest);
  }

  async findAccessRequest(id: number): Promise<AccessRequest | null> {
    const row = await this.baseQuery().where('s.cdSolicitudAcceso', id).first();
    return row ? toRequest(row) : null;
  }

  async resolveAccessRequest(
    id: number,
    input: { atendidaPorId: number; usuarioObjetivoId: number | null; observacion: string | null; at: Date },
  ): Promise<void> {
    await this.connection.current()('TD_SOLICITUDES_ACCESO').where({ cdSolicitudAcceso: id }).update({
      dsEstado: 'ATENDIDA',
      cdUsuarioAtiende: input.atendidaPorId,
      cdUsuarioObjetivo: input.usuarioObjetivoId,
      dsObservacion: input.observacion,
      feAtencion: toDbDateTime(input.at),
    });
  }

  private baseQuery() {
    return this.connection
      .current()('TD_SOLICITUDES_ACCESO as s')
      .leftJoin('TD_USUARIOS as o', 'o.cdUsuario', 's.cdUsuarioObjetivo')
      .leftJoin('TD_USUARIOS as a', 'a.cdUsuario', 's.cdUsuarioAtiende')
      .select<AccessRow[]>(
        's.cdSolicitudAcceso',
        's.dsNombre',
        's.dsContacto',
        's.dsIdentificador',
        's.dsMensaje',
        's.dsEstado',
        's.cdUsuarioObjetivo',
        'o.dsUsuario as dsUsuarioObjetivo',
        'a.dsUsuario as dsAtiende',
        's.feAtencion',
        's.dsObservacion',
        's.feAlta',
      );
  }
}

function toRequest(row: AccessRow): AccessRequest {
  return {
    id: row.cdSolicitudAcceso,
    nombre: row.dsNombre,
    contacto: row.dsContacto,
    identificador: row.dsIdentificador,
    mensaje: row.dsMensaje,
    estado: row.dsEstado,
    usuarioObjetivoId: row.cdUsuarioObjetivo,
    usuarioObjetivo: row.dsUsuarioObjetivo,
    atendidaPor: row.dsAtiende,
    atendidaAt: fromDbDateTime(row.feAtencion),
    observacion: row.dsObservacion,
    createdAt: fromDbDateTime(row.feAlta)!,
  };
}
