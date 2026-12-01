import { Injectable } from '@nestjs/common';
import { toDbDateTime, toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import { type Consulta, type ConsultaFilter, ConsultasRepository } from './consultas.repository.js';

type Row = Record<string, unknown>;

@Injectable()
export class KnexConsultasRepository extends ConsultasRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async insert(consulta: { edicionId: number; alumnoId: number; pregunta: string }): Promise<number> {
    const [id] = await this.connection.current()('TD_CONSULTAS').insert({
      cdEdicion: consulta.edicionId,
      cdAlumno: consulta.alumnoId,
      dsPregunta: consulta.pregunta,
    });
    return id;
  }

  async findById(id: number): Promise<Consulta | null> {
    const row = await this.baseQuery().where('c.cdConsulta', id).first();
    return row ? toConsulta(row) : null;
  }

  async list(filter: ConsultaFilter): Promise<Consulta[]> {
    const query = this.baseQuery().orderBy('c.cdConsulta', 'desc');
    if (filter.estado) query.where('c.dsEstado', filter.estado);
    if (filter.alumnoId) query.where('c.cdAlumno', filter.alumnoId);
    if (filter.edicionId) query.where('c.cdEdicion', filter.edicionId);
    if (filter.propuestaId) query.where('e.cdPropuesta', filter.propuestaId);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('a.dsNombre', 'like', term)
          .orWhere('a.dsApellido', 'like', term)
          .orWhere('a.dsDni', 'like', term)
          .orWhere('p.dsPropuesta', 'like', term)
          .orWhere('e.dsEdicion', 'like', term)
          .orWhere('c.dsPregunta', 'like', term),
      );
    }
    return (await query).map(toConsulta);
  }

  async countPendingOf(alumnoId: number, edicionId: number): Promise<number> {
    const row = await this.connection.current()('TD_CONSULTAS').where({ cdAlumno: alumnoId, cdEdicion: edicionId, dsEstado: 'PENDIENTE' }).count({ total: '*' }).first();
    return Number(row?.total ?? 0);
  }

  async countPending(): Promise<number> {
    const row = await this.connection.current()('TD_CONSULTAS').where({ dsEstado: 'PENDIENTE' }).count({ total: '*' }).first();
    return Number(row?.total ?? 0);
  }

  async answer(id: number, respuesta: string, userId: number, at: Date): Promise<boolean> {
    const updated = await this.connection
      .current()('TD_CONSULTAS')
      .where({ cdConsulta: id })
      .whereIn('dsEstado', ['PENDIENTE', 'RESPONDIDA'])
      .update({ dsEstado: 'RESPONDIDA', dsRespuesta: respuesta, cdUsuarioResponde: userId, feRespuesta: toDbDateTime(at) });
    return updated === 1;
  }

  async discard(id: number, userId: number, at: Date): Promise<boolean> {
    const updated = await this.connection
      .current()('TD_CONSULTAS')
      .where({ cdConsulta: id })
      .whereIn('dsEstado', ['PENDIENTE', 'RESPONDIDA'])
      .update({ dsEstado: 'DESCARTADA', cdUsuarioResponde: userId, feRespuesta: toDbDateTime(at) });
    return updated === 1;
  }

  private baseQuery() {
    const db = this.connection.current();
    return db('TD_CONSULTAS as c')
      .join('TD_ALUMNOS as a', 'a.cdAlumno', 'c.cdAlumno')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'c.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .leftJoin('TD_USUARIOS as u', 'u.cdUsuario', 'c.cdUsuarioResponde')
      .select(
        'c.*',
        'a.dsNombre',
        'a.dsApellido',
        'a.dsDni',
        'e.dsEdicion',
        'e.cdPropuesta',
        'p.dsPropuesta',
        db.raw("CONCAT(u.dsApellido, ', ', u.dsNombre) AS dsResponde"),
      );
  }
}

function toConsulta(row: Row): Consulta {
  return {
    id: row.cdConsulta as number,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    alumnoId: row.cdAlumno as number,
    alumnoNombre: row.dsNombre as string,
    alumnoApellido: row.dsApellido as string,
    alumno: `${row.dsApellido as string}, ${row.dsNombre as string}`,
    alumnoDni: row.dsDni as string,
    pregunta: row.dsPregunta as string,
    estado: row.dsEstado as Consulta['estado'],
    respuesta: (row.dsRespuesta as string | null) ?? null,
    respondidaPor: (row.dsResponde as string | null) ?? null,
    respondidaAt: toIso(row.feRespuesta as string | null),
    createdAt: toIso(row.feAlta as string)!,
  };
}
