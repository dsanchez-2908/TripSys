import { Injectable } from '@nestjs/common';
import { toDbDateTime, toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import type { BecaAplicaA } from '../propuestas/arancel.domain.js';
import {
  type BecaApproval,
  BecasRepository,
  type NewSolicitudBeca,
  type SolicitudBeca,
  type SolicitudBecaFilter,
} from './becas.repository.js';

type Row = Record<string, unknown>;

const optionalNumber = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));

@Injectable()
export class KnexBecasRepository extends BecasRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async insert(solicitud: NewSolicitudBeca): Promise<number> {
    const [id] = await this.connection.current()('TD_SOLICITUDES_BECA').insert({
      cdInscripcion: solicitud.inscripcionId,
      cdAlumno: solicitud.alumnoId,
      dsDescripcion: solicitud.descripcion,
      dsRequisitos: solicitud.requisitos,
    });
    return id;
  }

  async findById(id: number): Promise<SolicitudBeca | null> {
    const row = await this.baseQuery().where('s.cdSolicitudBeca', id).first();
    return row ? toSolicitud(row) : null;
  }

  async list(filter: SolicitudBecaFilter): Promise<SolicitudBeca[]> {
    const query = this.baseQuery().orderBy('s.cdSolicitudBeca', 'desc');
    if (filter.estado) query.where('s.dsEstado', filter.estado);
    if (filter.alumnoId) query.where('s.cdAlumno', filter.alumnoId);
    if (filter.edicionId) query.where('e.cdEdicion', filter.edicionId);
    if (filter.propuestaId) query.where('e.cdPropuesta', filter.propuestaId);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('a.dsNombre', 'like', term)
          .orWhere('a.dsApellido', 'like', term)
          .orWhere('a.dsDni', 'like', term)
          .orWhere('p.dsPropuesta', 'like', term)
          .orWhere('e.dsEdicion', 'like', term),
      );
    }
    return (await query).map(toSolicitud);
  }

  async approve(id: number, approval: BecaApproval): Promise<boolean> {
    const updated = await this.connection.current()('TD_SOLICITUDES_BECA').where({ cdSolicitudBeca: id, dsEstado: 'PENDIENTE' }).update({
      dsEstado: 'APROBADA',
      cdBeca: approval.becaId,
      nuPorcentaje: approval.porcentaje,
      nuMonto: approval.monto,
      dsAplicaA: approval.aplicaA,
      dsMotivo: approval.observacion,
      cdUsuarioEvalua: approval.userId,
      feEvaluacion: toDbDateTime(approval.at),
    });
    return updated === 1;
  }

  async reject(id: number, motivo: string, userId: number, at: Date): Promise<boolean> {
    const updated = await this.connection.current()('TD_SOLICITUDES_BECA').where({ cdSolicitudBeca: id, dsEstado: 'PENDIENTE' }).update({
      dsEstado: 'RECHAZADA',
      dsMotivo: motivo,
      cdUsuarioEvalua: userId,
      feEvaluacion: toDbDateTime(at),
    });
    return updated === 1;
  }

  async hasPayments(inscripcionId: number): Promise<boolean> {
    const row = await this.connection.current()('TD_PAGOS').where({ cdInscripcion: inscripcionId }).whereIn('dsEstado', ['PENDIENTE', 'APROBADO']).first('cdPago');
    return row !== undefined;
  }

  async countPending(): Promise<number> {
    const row = await this.connection.current()('TD_SOLICITUDES_BECA').where({ dsEstado: 'PENDIENTE' }).count({ total: '*' }).first();
    return Number(row?.total ?? 0);
  }

  private baseQuery() {
    return this.connection
      .current()('TD_SOLICITUDES_BECA as s')
      .join('TD_INSCRIPCIONES as i', 'i.cdInscripcion', 's.cdInscripcion')
      .join('TD_ALUMNOS as a', 'a.cdAlumno', 's.cdAlumno')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'i.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .leftJoin('TD_BECAS as b', 'b.cdBeca', 's.cdBeca')
      .leftJoin('TD_USUARIOS as u', 'u.cdUsuario', 's.cdUsuarioEvalua')
      .select(
        's.*',
        'i.dsEstado as dsEstadoInscripcion',
        'a.dsNombre',
        'a.dsApellido',
        'a.dsDni',
        'e.cdEdicion',
        'e.dsEdicion',
        'e.cdPropuesta',
        'p.dsPropuesta',
        'b.dsBeca',
        this.connection.current().raw("CONCAT(u.dsApellido, ', ', u.dsNombre) AS dsEvaluador"),
      );
  }
}

function toSolicitud(row: Row): SolicitudBeca {
  return {
    id: row.cdSolicitudBeca as number,
    inscripcionId: row.cdInscripcion as number,
    inscripcionEstado: row.dsEstadoInscripcion as string,
    alumnoId: row.cdAlumno as number,
    alumno: `${row.dsApellido as string}, ${row.dsNombre as string}`,
    alumnoDni: row.dsDni as string,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    descripcion: row.dsDescripcion as string,
    requisitos: (row.dsRequisitos as string | null) ?? null,
    estado: row.dsEstado as SolicitudBeca['estado'],
    becaId: optionalNumber(row.cdBeca),
    beca: (row.dsBeca as string | null) ?? null,
    porcentaje: optionalNumber(row.nuPorcentaje),
    monto: optionalNumber(row.nuMonto),
    aplicaA: (row.dsAplicaA as BecaAplicaA | null) ?? null,
    motivo: (row.dsMotivo as string | null) ?? null,
    evaluadaPor: (row.dsEvaluador as string | null) ?? null,
    evaluadaAt: toIso(row.feEvaluacion as string | null),
    createdAt: toIso(row.feAlta as string)!,
  };
}
