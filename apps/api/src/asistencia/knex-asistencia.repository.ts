import { Injectable } from '@nestjs/common';
import { toDbDateTime } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import {
  type AsistenciaAlumno,
  AsistenciaRepository,
  type AttendanceInput,
  type ClaseContext,
  type ClasePendiente,
  type ProfesorEdicion,
  type ProximaClase,
  type RosterEntry,
  type StudentAttendanceRow,
} from './asistencia.repository.js';

type Row = Record<string, unknown>;
const hhmm = (value: unknown): string => String(value).slice(0, 5);

@Injectable()
export class KnexAsistenciaRepository extends AsistenciaRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async findClase(claseId: number): Promise<ClaseContext | null> {
    const row = await this.claseQuery().where('cl.cdClase', claseId).first();
    return row ? toClase(row) : null;
  }

  async roster(claseId: number): Promise<RosterEntry[]> {
    const db = this.connection.current();
    const rows = await db('TD_CLASES as c')
      .join('TD_INSCRIPCIONES as i', function () {
        this.on('i.cdEdicion', 'c.cdEdicion').andOn('i.dsEstado', db.raw('?', ['CONFIRMADA'])).andOn('i.snCursadaHabilitada', db.raw('1'));
      })
      .join('TD_ALUMNOS as a', 'a.cdAlumno', 'i.cdAlumno')
      .leftJoin('TD_ASISTENCIAS as s', function () {
        this.on('s.cdClase', 'c.cdClase').andOn('s.cdInscripcion', 'i.cdInscripcion');
      })
      .where('c.cdClase', claseId)
      .where((builder) =>
        builder.whereNull('c.cdEdicionComponente').orWhereExists(
          db('TD_INSCRIPCIONES_COMPONENTES as ic')
            .whereRaw('ic.cdInscripcion = i.cdInscripcion')
            .whereRaw('ic.cdEdicionComponente = c.cdEdicionComponente')
            .whereIn('ic.dsEstado', ['CONFIRMADA', 'APROBADA'])
            .select(db.raw('1')),
        ),
      )
      .orderBy('a.dsApellido')
      .orderBy('a.dsNombre')
      .select('i.cdInscripcion', 'a.cdAlumno', 'a.dsNombre', 'a.dsApellido', 'a.dsDni', 's.cdEstadoAsistencia', 's.dsObservacion');
    return rows.map((row: Row) => ({
      inscripcionId: row.cdInscripcion as number,
      alumnoId: row.cdAlumno as number,
      alumno: `${row.dsApellido as string}, ${row.dsNombre as string}`,
      dni: row.dsDni as string,
      estadoAsistenciaId: (row.cdEstadoAsistencia as number | null) ?? null,
      observacion: (row.dsObservacion as string | null) ?? null,
    }));
  }

  async validEstadoIds(): Promise<number[]> {
    const rows = await this.connection.current()('TD_ESTADOS_ASISTENCIA').where({ snActivo: 1 }).select('cdEstadoAsistencia');
    return rows.map((row: Row) => row.cdEstadoAsistencia as number);
  }

  async save(claseId: number, records: AttendanceInput[], userId: number, at: Date): Promise<void> {
    if (records.length === 0) return;
    await this.connection
      .current()('TD_ASISTENCIAS')
      .insert(
        records.map((record) => ({
          cdClase: claseId,
          cdInscripcion: record.inscripcionId,
          cdEstadoAsistencia: record.estadoAsistenciaId,
          dsObservacion: record.observacion,
          cdUsuarioRegistra: userId,
          feRegistro: toDbDateTime(at),
        })),
      )
      .onConflict(['cdClase', 'cdInscripcion'])
      .merge(['cdEstadoAsistencia', 'dsObservacion', 'cdUsuarioRegistra', 'feRegistro']);
  }

  async edicionesOfProfesor(profesorId: number, today: string): Promise<ProfesorEdicion[]> {
    const rows = await this.connection
      .current()('TD_CLASES as cl')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'cl.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .join('TD_MODALIDADES as m', 'm.cdModalidad', 'e.cdModalidad')
      .where('cl.cdProfesor', profesorId)
      .groupBy('e.cdEdicion', 'e.dsEdicion', 'p.dsPropuesta', 'e.dsEstado', 'e.feInicio', 'e.feFin', 'm.dsModalidad')
      .orderBy('e.feInicio', 'desc')
      .select(
        'e.cdEdicion',
        'e.dsEdicion',
        'p.dsPropuesta',
        'e.dsEstado',
        'e.feInicio',
        'e.feFin',
        'm.dsModalidad',
        this.connection.current().raw('COUNT(*) AS nuClases'),
        this.connection.current().raw('MIN(CASE WHEN cl.feClase >= ? THEN cl.feClase END) AS feProxima', [today]),
      );
    return rows.map((row: Row) => ({
      edicionId: row.cdEdicion as number,
      edicion: row.dsEdicion as string,
      propuesta: row.dsPropuesta as string,
      estado: row.dsEstado as string,
      inicio: row.feInicio as string,
      fin: row.feFin as string,
      modalidad: row.dsModalidad as string,
      clases: Number(row.nuClases),
      proximaClase: (row.feProxima as string | null) ?? null,
    }));
  }

  async proximasClases(profesorId: number, today: string, limit: number): Promise<ProximaClase[]> {
    const rows = await this.claseQuery()
      .where('cl.cdProfesor', profesorId)
      .where('cl.feClase', '>=', today)
      .whereIn('e.dsEstado', ['ABIERTA', 'EN_CURSO'])
      // Una vez cargada la asistencia la clase deja de ofrecerse al profesor.
      .whereNotExists(this.connection.current()('TD_ASISTENCIAS as s').whereRaw('s.cdClase = cl.cdClase').select(this.connection.current().raw('1')))
      .orderBy(['cl.feClase', 'cl.feHoraInicio'])
      .limit(limit);
    return rows.map(toClase);
  }

  async clasesDeEdicion(edicionId: number): Promise<ClaseContext[]> {
    const rows = await this.claseQuery().where('cl.cdEdicion', edicionId).orderBy(['cl.feClase', 'cl.feHoraInicio', 'cl.cdClase']);
    return rows.map(toClase);
  }

  async clasesSinAsistencia(today: string): Promise<ClasePendiente[]> {
    const db = this.connection.current();
    const rows = await this.claseQuery()
      .where('cl.feClase', '<', today)
      .where('p.snRequiereAsistencia', 1)
      .whereNot('e.dsEstado', 'CANCELADA')
      .whereNotExists(db('TD_ASISTENCIAS as s').whereRaw('s.cdClase = cl.cdClase').select(db.raw('1')))
      .orderBy(['cl.feClase', 'cl.feHoraInicio']);
    return rows.map(toClase);
  }

  async clasesDeProfesor(profesorId: number, edicionId: number): Promise<ClaseContext[]> {
    const rows = await this.claseQuery().where({ 'cl.cdProfesor': profesorId, 'cl.cdEdicion': edicionId }).orderBy(['cl.feClase', 'cl.feHoraInicio']);
    return rows.map(toClase);
  }

  async profesorTeachesEdicion(profesorId: number, edicionId: number): Promise<boolean> {
    return (await this.connection.current()('TD_CLASES').where({ cdProfesor: profesorId, cdEdicion: edicionId }).first('cdClase')) !== undefined;
  }

  async dictadas(edicionId: number, today: string): Promise<number> {
    const row = await this.connection
      .current()('TD_CLASES')
      .where({ cdEdicion: edicionId })
      .where('feClase', '<=', today)
      .count({ total: '*' })
      .first();
    return Number((row as Row).total);
  }

  async resumenEdicion(edicionId: number): Promise<StudentAttendanceRow[]> {
    const db = this.connection.current();
    const rows = await db('TD_INSCRIPCIONES as i')
      .join('TD_ALUMNOS as a', 'a.cdAlumno', 'i.cdAlumno')
      .leftJoin('TD_ASISTENCIAS as s', 's.cdInscripcion', 'i.cdInscripcion')
      .leftJoin('TD_ESTADOS_ASISTENCIA as es', 'es.cdEstadoAsistencia', 's.cdEstadoAsistencia')
      .where('i.cdEdicion', edicionId)
      .whereIn('i.dsEstado', ['CONFIRMADA', 'FINALIZADA', 'INCOMPLETA'])
      .orderBy('a.dsApellido')
      .orderBy('a.dsNombre')
      .select('i.cdInscripcion', 'a.cdAlumno', 'a.dsNombre', 'a.dsApellido', 'a.dsDni', 'es.snCuentaFalta', 's.cdAsistencia');
    const byInscripcion = new Map<number, StudentAttendanceRow>();
    for (const row of rows as Row[]) {
      const id = row.cdInscripcion as number;
      const entry =
        byInscripcion.get(id) ??
        {
          inscripcionId: id,
          alumnoId: row.cdAlumno as number,
          alumno: `${row.dsApellido as string}, ${row.dsNombre as string}`,
          dni: row.dsDni as string,
          cuentaFalta: [],
        };
      if (row.cdAsistencia !== null) entry.cuentaFalta.push(row.snCuentaFalta === 1);
      byInscripcion.set(id, entry);
    }
    return [...byInscripcion.values()];
  }

  async asistenciasDeAlumno(alumnoId: number): Promise<AsistenciaAlumno[]> {
    const rows = await this.connection
      .current()('TD_ASISTENCIAS as s')
      .join('TD_INSCRIPCIONES as i', 'i.cdInscripcion', 's.cdInscripcion')
      .join('TD_CLASES as cl', 'cl.cdClase', 's.cdClase')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'cl.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .join('TD_ESTADOS_ASISTENCIA as es', 'es.cdEstadoAsistencia', 's.cdEstadoAsistencia')
      .where('i.cdAlumno', alumnoId)
      .orderBy('cl.feClase', 'desc')
      .select('s.*', 'cl.nuClase', 'cl.feClase', 'cl.dsTema', 'e.cdEdicion', 'e.dsEdicion', 'p.dsPropuesta', 'es.dsEstadoAsistencia', 'es.snCuentaFalta');
    return rows.map((row: Row) => ({
      claseId: row.cdClase as number,
      inscripcionId: row.cdInscripcion as number,
      edicionId: row.cdEdicion as number,
      edicion: row.dsEdicion as string,
      propuesta: row.dsPropuesta as string,
      numero: row.nuClase as number,
      fecha: row.feClase as string,
      tema: (row.dsTema as string | null) ?? null,
      estado: row.dsEstadoAsistencia as string,
      cuentaFalta: row.snCuentaFalta === 1,
      observacion: (row.dsObservacion as string | null) ?? null,
    }));
  }

  async clasesDictadasPorEdicion(today: string): Promise<Map<number, number>> {
    const rows = await this.connection
      .current()('TD_CLASES')
      .where('feClase', '<=', today)
      .groupBy('cdEdicion')
      .select('cdEdicion', this.connection.current().raw('COUNT(*) AS nuTotal'));
    return new Map((rows as Row[]).map((row) => [row.cdEdicion as number, Number(row.nuTotal)]));
  }

  private claseQuery() {
    const db = this.connection.current();
    return db('TD_CLASES as cl')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'cl.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .join('TD_PROFESORES as pr', 'pr.cdProfesor', 'cl.cdProfesor')
      .leftJoin('TD_EDICIONES_COMPONENTES as ec', 'ec.cdEdicionComponente', 'cl.cdEdicionComponente')
      .leftJoin('TD_COMPONENTES as c', 'c.cdComponente', 'ec.cdComponente')
      .select(
        'cl.*',
        'e.dsEdicion',
        'p.dsPropuesta',
        'p.snRequiereAsistencia',
        'c.dsComponente',
        'pr.dsNombre as dsNombreProfesor',
        'pr.dsApellido as dsApellidoProfesor',
        db.raw('(SELECT COUNT(*) FROM TD_ASISTENCIAS s WHERE s.cdClase = cl.cdClase) AS nuRegistrados'),
      );
  }
}

function toClase(row: Row): ClaseContext {
  return {
    claseId: row.cdClase as number,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    propuesta: row.dsPropuesta as string,
    requiereAsistencia: row.snRequiereAsistencia === 1,
    ofertaId: (row.cdEdicionComponente as number | null) ?? null,
    componente: (row.dsComponente as string | null) ?? null,
    profesorId: row.cdProfesor as number,
    numero: row.nuClase as number,
    fecha: row.feClase as string,
    horaInicio: hhmm(row.feHoraInicio),
    horaFin: hhmm(row.feHoraFin),
    tema: (row.dsTema as string | null) ?? null,
    profesor: `${row.dsApellidoProfesor as string}, ${row.dsNombreProfesor as string}`,
    esVirtual: row.snVirtual === 1,
    linkProfesor: (row.dsLinkProfesor as string | null) ?? null,
    linkAlumnos: (row.dsLinkAlumnos as string | null) ?? null,
    registrados: Number(row.nuRegistrados),
  };
}
