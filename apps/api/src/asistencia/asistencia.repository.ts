export type ClaseContext = {
  claseId: number;
  edicionId: number;
  edicion: string;
  propuesta: string;
  requiereAsistencia: boolean;
  ofertaId: number | null;
  componente: string | null;
  profesorId: number;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  profesor: string;
  /** Clase virtual: links de videollamada para el profesor y para los alumnos. */
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
  /** Cantidad de alumnos con asistencia ya cargada (0 = la clase todavía no tiene asistencia). */
  registrados: number;
};

export type ClasePendiente = ClaseContext;

export type RosterEntry = {
  inscripcionId: number;
  alumnoId: number;
  alumno: string;
  dni: string;
  estadoAsistenciaId: number | null;
  observacion: string | null;
};

export type AttendanceInput = { inscripcionId: number; estadoAsistenciaId: number; observacion: string | null };

export type ProfesorEdicion = {
  edicionId: number;
  edicion: string;
  propuesta: string;
  estado: string;
  inicio: string;
  fin: string;
  modalidad: string;
  clases: number;
  proximaClase: string | null;
};

export type ProximaClase = ClaseContext;

export type AsistenciaAlumno = {
  claseId: number;
  inscripcionId: number;
  edicionId: number;
  edicion: string;
  propuesta: string;
  numero: number;
  fecha: string;
  tema: string | null;
  estado: string;
  cuentaFalta: boolean;
  observacion: string | null;
};

export type StudentAttendanceRow = {
  inscripcionId: number;
  alumnoId: number;
  alumno: string;
  dni: string;
  cuentaFalta: boolean[];
};

/** Puerto de persistencia de la asistencia (`TD_ASISTENCIAS`) y de las consultas de clases por docente. */
export abstract class AsistenciaRepository {
  abstract findClase(claseId: number): Promise<ClaseContext | null>;
  abstract roster(claseId: number): Promise<RosterEntry[]>;
  abstract validEstadoIds(): Promise<number[]>;
  abstract save(claseId: number, records: AttendanceInput[], userId: number, at: Date): Promise<void>;
  abstract edicionesOfProfesor(profesorId: number, today: string): Promise<ProfesorEdicion[]>;
  abstract proximasClases(profesorId: number, today: string, limit: number): Promise<ProximaClase[]>;
  abstract clasesDeProfesor(profesorId: number, edicionId: number): Promise<ClaseContext[]>;
  abstract profesorTeachesEdicion(profesorId: number, edicionId: number): Promise<boolean>;
  abstract dictadas(edicionId: number, today: string): Promise<number>;
  abstract resumenEdicion(edicionId: number): Promise<StudentAttendanceRow[]>;
  abstract asistenciasDeAlumno(alumnoId: number): Promise<AsistenciaAlumno[]>;
  abstract clasesDictadasPorEdicion(today: string): Promise<Map<number, number>>;
  /** Todas las clases de la edición con la cantidad de alumnos que ya tienen asistencia. */
  abstract clasesDeEdicion(edicionId: number): Promise<ClaseContext[]>;
  /** Clases ya vencidas (antes de hoy) de propuestas que exigen asistencia y sin ningún registro cargado. */
  abstract clasesSinAsistencia(today: string): Promise<ClasePendiente[]>;
}
