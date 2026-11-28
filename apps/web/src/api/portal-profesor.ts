import { apiFetch } from './http';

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
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
  /** Alumnos que ya tienen asistencia cargada en la clase. */
  registrados: number;
};

export type ProximaClase = ClaseContext & { alumnos: number };

export type RosterEntry = {
  inscripcionId: number;
  alumnoId: number;
  alumno: string;
  dni: string;
  estadoAsistenciaId: number | null;
  observacion: string | null;
};

export type ClaseRoster = {
  clase: ClaseContext;
  alumnos: RosterEntry[];
  puedeTomarAsistencia: boolean;
  asistenciaCargada: boolean;
};

export type ResumenAlumno = {
  inscripcionId: number;
  alumnoId: number;
  alumno: string;
  dni: string;
  clasesDictadas: number;
  registradas: number;
  faltas: number;
  porcentajeAsistencia: number | null;
};

export type EdicionAsistencia = {
  edicionId: number;
  edicion: string;
  clasesDictadas: number;
  alumnos: ResumenAlumno[];
};

export type EstadoAsistencia = {
  id: number;
  nombre: string;
  activo: boolean;
  cuentaFalta: boolean;
};

export type RegistroAsistencia = {
  inscripcionId: number;
  estadoAsistenciaId: number;
  observacion: string | null;
};

export const listMisEdiciones = () => apiFetch<ProfesorEdicion[]>('/mis-ediciones');

export const listMisClasesDeEdicion = (edicionId: number) =>
  apiFetch<ClaseContext[]>(`/mis-ediciones/${edicionId}/clases`);

export const listProximasClases = (limite: number) =>
  apiFetch<ProximaClase[]>(`/mis-clases/proximas?limite=${limite}`);

export const getResumenAsistencia = (edicionId: number) =>
  apiFetch<EdicionAsistencia>(`/ediciones/${edicionId}/asistencia`);

export const getRoster = (claseId: number) => apiFetch<ClaseRoster>(`/clases/${claseId}/asistencia`);

export const saveAsistencia = (claseId: number, registros: RegistroAsistencia[]) =>
  apiFetch<ClaseRoster>(`/clases/${claseId}/asistencia`, { method: 'PUT', body: { registros } });

export const listEstadosAsistencia = () =>
  apiFetch<EstadoAsistencia[]>('/catalogos/estados-asistencia');
