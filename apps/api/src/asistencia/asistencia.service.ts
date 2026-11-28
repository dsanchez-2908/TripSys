import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Clock, todayInArgentina } from '../common/clock.js';
import { Transactions } from '../database/transactions.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { History } from '../history/history.js';
import type { CurrentUser } from '../users/current-user.js';
import { type AttendanceSummary, canTakeAttendance, summarizeAttendance } from './asistencia.domain.js';
import {
  type AsistenciaAlumno,
  AsistenciaRepository,
  type AttendanceInput,
  type ClaseContext,
  type ProfesorEdicion,
  type ProximaClase,
  type RosterEntry,
} from './asistencia.repository.js';

export type ClaseRoster = { clase: ClaseContext; alumnos: RosterEntry[]; puedeTomarAsistencia: boolean; asistenciaCargada: boolean };
export type StudentSummary = { inscripcionId: number; alumnoId: number; alumno: string; dni: string } & AttendanceSummary;
export type EdicionAsistencia = { edicionId: number; edicion: string; clasesDictadas: number; alumnos: StudentSummary[] };

export type ClaseEstadoAsistencia = 'CARGADA' | 'PENDIENTE' | 'HOY' | 'FUTURA' | 'NO_REQUERIDA';
export type ClaseAsistenciaView = { clase: ClaseContext; estado: ClaseEstadoAsistencia; registrados: number; esperados: number };

export type ProfesorPendiente = {
  profesorId: number;
  profesor: string;
  pendientes: number;
  /** Fecha de la clase pendiente más antigua. */
  desde: string;
  clases: { claseId: number; edicionId: number; edicion: string; propuesta: string; numero: number; fecha: string; horaInicio: string; horaFin: string; esperados: number }[];
};
export type AsistenciaPendiente = { totalClases: number; profesores: ProfesorPendiente[] };

@Injectable()
export class AsistenciaService {
  constructor(
    private readonly repository: AsistenciaRepository,
    private readonly ediciones: EdicionesService,
    private readonly history: History,
    private readonly transactions: Transactions,
    private readonly clock: Clock,
  ) {}

  /** La clase con sus alumnos y la asistencia ya cargada. Un profesor solo accede a sus clases (404 si no son suyas). */
  async roster(user: CurrentUser, claseId: number): Promise<ClaseRoster> {
    const clase = await this.visibleClase(user, claseId);
    const cargada = clase.registrados > 0;
    // El profesor carga una sola vez; corregir después es tarea de Administración o Supervisión.
    const lockedForUser = user.role === 'PROFESOR' && cargada;
    return {
      clase,
      alumnos: await this.repository.roster(claseId),
      asistenciaCargada: cargada,
      puedeTomarAsistencia: clase.requiereAsistencia && canTakeAttendance(clase.fecha, this.today()) && !lockedForUser,
    };
  }

  async register(user: CurrentUser, claseId: number, records: AttendanceInput[]): Promise<ClaseRoster> {
    const clase = await this.visibleClase(user, claseId);
    if (!clase.requiereAsistencia) throw new BadRequestException('Esta propuesta no requiere tomar asistencia');
    if (!canTakeAttendance(clase.fecha, this.today())) throw new BadRequestException('Todavía no se puede tomar asistencia de una clase futura');
    const alreadyLoaded = clase.registrados > 0;
    if (user.role === 'PROFESOR' && alreadyLoaded) {
      throw new ConflictException('La asistencia de esta clase ya fue cargada. Si hay un error, pedile a Administración o Supervisión que la corrija.');
    }

    const roster = await this.repository.roster(claseId);
    const allowedInscripciones = new Set(roster.map((entry) => entry.inscripcionId));
    const validEstados = new Set(await this.repository.validEstadoIds());
    const problems: string[] = [];
    for (const record of records) {
      if (!allowedInscripciones.has(record.inscripcionId)) problems.push(`La inscripción ${record.inscripcionId} no corresponde a esta clase`);
      if (!validEstados.has(record.estadoAsistenciaId)) problems.push(`Estado de asistencia inválido (${record.estadoAsistenciaId})`);
    }
    if (new Set(records.map((record) => record.inscripcionId)).size !== records.length) problems.push('Hay alumnos repetidos en la carga');
    // La primera carga del profesor es definitiva: tiene que cubrir a todos los alumnos de la clase.
    if (user.role === 'PROFESOR' && new Set(records.map((record) => record.inscripcionId)).size < roster.length) {
      problems.push('Marcá el estado de todos los alumnos antes de guardar: después no se puede modificar');
    }
    if (problems.length > 0) throw new BadRequestException(problems);

    await this.transactions.run(async () => {
      await this.repository.save(claseId, records, user.id, this.clock.now());
      await this.history.record({
        entity: 'CLASE',
        entityId: claseId,
        action: alreadyLoaded ? 'ASISTENCIA_CORREGIDA' : 'ASISTENCIA_REGISTRADA',
        detail: { alumnos: records.length },
        userId: user.id,
      });
    });
    return this.roster(user, claseId);
  }

  /** Administración y Supervisión: estado de la asistencia de cada clase de una edición. */
  async clasesDeEdicion(edicionId: number): Promise<ClaseAsistenciaView[]> {
    await this.ediciones.get(edicionId);
    const today = this.today();
    const views: ClaseAsistenciaView[] = [];
    for (const clase of await this.repository.clasesDeEdicion(edicionId)) {
      const esperados = clase.requiereAsistencia ? (await this.repository.roster(clase.claseId)).length : 0;
      const estado: ClaseEstadoAsistencia = !clase.requiereAsistencia
        ? 'NO_REQUERIDA'
        : clase.registrados > 0
          ? 'CARGADA'
          : clase.fecha < today
            ? 'PENDIENTE'
            : clase.fecha === today
              ? 'HOY'
              : 'FUTURA';
      views.push({ clase, estado, registrados: clase.registrados, esperados });
    }
    return views;
  }

  /** Control de la carga: por profesor, las clases ya vencidas a las que todavía no se les tomó asistencia. */
  async pendientes(): Promise<AsistenciaPendiente> {
    const byProfesor = new Map<number, ProfesorPendiente>();
    for (const clase of await this.repository.clasesSinAsistencia(this.today())) {
      const esperados = (await this.repository.roster(clase.claseId)).length;
      if (esperados === 0) continue;
      const entry = byProfesor.get(clase.profesorId) ?? { profesorId: clase.profesorId, profesor: clase.profesor, pendientes: 0, desde: clase.fecha, clases: [] };
      entry.pendientes += 1;
      if (clase.fecha < entry.desde) entry.desde = clase.fecha;
      entry.clases.push({
        claseId: clase.claseId,
        edicionId: clase.edicionId,
        edicion: clase.edicion,
        propuesta: clase.propuesta,
        numero: clase.numero,
        fecha: clase.fecha,
        horaInicio: clase.horaInicio,
        horaFin: clase.horaFin,
        esperados,
      });
      byProfesor.set(clase.profesorId, entry);
    }
    const profesores = [...byProfesor.values()].sort((a, b) => b.pendientes - a.pendientes || a.desde.localeCompare(b.desde));
    return { totalClases: profesores.reduce((sum, item) => sum + item.pendientes, 0), profesores };
  }

  misEdiciones(user: CurrentUser): Promise<ProfesorEdicion[]> {
    return this.repository.edicionesOfProfesor(this.requireProfesor(user), this.today());
  }

  proximasClases(user: CurrentUser, limit = 10): Promise<ProximaClase[]> {
    return this.repository.proximasClases(this.requireProfesor(user), this.today(), limit);
  }

  /** Las clases que dicta este profesor en una edición (no ve las de otros docentes). */
  async misClasesDeEdicion(user: CurrentUser, edicionId: number): Promise<ClaseContext[]> {
    const clases = await this.repository.clasesDeProfesor(this.requireProfesor(user), edicionId);
    if (clases.length === 0) throw new NotFoundException('Edición inexistente');
    return clases;
  }

  /** Alumnos de una edición con su resumen de asistencia; el profesor solo ve ediciones donde dicta alguna clase. */
  async resumenEdicion(user: CurrentUser, edicionId: number): Promise<EdicionAsistencia> {
    if (user.role === 'PROFESOR' && !(await this.repository.profesorTeachesEdicion(this.requireProfesor(user), edicionId))) {
      throw new NotFoundException('Edición inexistente');
    }
    const edicion = await this.ediciones.get(edicionId);
    const dictadas = await this.repository.dictadas(edicionId, this.today());
    const rows = await this.repository.resumenEdicion(edicionId);
    return {
      edicionId,
      edicion: edicion.nombre,
      clasesDictadas: dictadas,
      alumnos: rows.map((row) => ({
        inscripcionId: row.inscripcionId,
        alumnoId: row.alumnoId,
        alumno: row.alumno,
        dni: row.dni,
        ...summarizeAttendance(
          row.cuentaFalta.map((cuentaFalta) => ({ cuentaFalta })),
          dictadas,
        ),
      })),
    };
  }

  /** Pestaña "Asistencias" del legajo: cada registro y el total de faltas por edición. */
  async deAlumno(alumnoId: number): Promise<{ registros: AsistenciaAlumno[]; faltasTotales: number; porEdicion: { edicionId: number; edicion: string; faltas: number }[] }> {
    const registros = await this.repository.asistenciasDeAlumno(alumnoId);
    const byEdicion = new Map<number, { edicionId: number; edicion: string; faltas: number }>();
    for (const registro of registros) {
      const entry = byEdicion.get(registro.edicionId) ?? { edicionId: registro.edicionId, edicion: `${registro.propuesta} · ${registro.edicion}`, faltas: 0 };
      if (registro.cuentaFalta) entry.faltas += 1;
      byEdicion.set(registro.edicionId, entry);
    }
    return {
      registros,
      faltasTotales: registros.filter((registro) => registro.cuentaFalta).length,
      porEdicion: [...byEdicion.values()],
    };
  }

  /** Resumen general para Supervisión: asistencia promedio por edición en curso. */
  async resumenGeneral(): Promise<{ edicionId: number; edicion: string; propuesta: string; clasesDictadas: number; alumnos: number; faltas: number; porcentajeAsistencia: number | null }[]> {
    const today = this.today();
    const dictadasPorEdicion = await this.repository.clasesDictadasPorEdicion(today);
    const activas = [...(await this.ediciones.list({ estado: 'EN_CURSO' })), ...(await this.ediciones.list({ estado: 'ABIERTA' }))];
    const result = [];
    for (const edicion of activas) {
      const dictadas = dictadasPorEdicion.get(edicion.id) ?? 0;
      const rows = await this.repository.resumenEdicion(edicion.id);
      const summaries = rows.map((row) =>
        summarizeAttendance(
          row.cuentaFalta.map((cuentaFalta) => ({ cuentaFalta })),
          dictadas,
        ),
      );
      const faltas = summaries.reduce((sum, summary) => sum + summary.faltas, 0);
      const possible = dictadas * rows.length;
      result.push({
        edicionId: edicion.id,
        edicion: edicion.nombre,
        propuesta: edicion.propuesta,
        clasesDictadas: dictadas,
        alumnos: rows.length,
        faltas,
        porcentajeAsistencia: possible === 0 ? null : Math.round(((possible - faltas) / possible) * 1000) / 10,
      });
    }
    return result;
  }

  private async visibleClase(user: CurrentUser, claseId: number): Promise<ClaseContext> {
    const clase = await this.repository.findClase(claseId);
    if (!clase) throw new NotFoundException('Clase inexistente');
    if (user.role === 'PROFESOR' && clase.profesorId !== user.profesorId) throw new NotFoundException('Clase inexistente');
    return clase;
  }

  private requireProfesor(user: CurrentUser): number {
    if (user.profesorId === null) throw new NotFoundException('El usuario no es profesor');
    return user.profesorId;
  }

  private today(): string {
    return todayInArgentina(this.clock);
  }
}
