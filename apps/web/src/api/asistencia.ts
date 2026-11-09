import { apiFetch } from './http';

export type AttendanceSummary = {
  clasesDictadas: number;
  registradas: number;
  faltas: number;
  porcentajeAsistencia: number | null;
};

export type EdicionAsistenciaAlumno = AttendanceSummary & {
  inscripcionId: number;
  alumnoId: number;
  alumno: string;
  dni: string;
};

export type EdicionAsistencia = {
  edicionId: number;
  edicion: string;
  clasesDictadas: number;
  alumnos: EdicionAsistenciaAlumno[];
};

export type AsistenciaResumenEdicion = {
  edicionId: number;
  edicion: string;
  propuesta: string;
  clasesDictadas: number;
  alumnos: number;
  faltas: number;
  porcentajeAsistencia: number | null;
};

export function getEdicionAsistencia(edicionId: number): Promise<EdicionAsistencia> {
  return apiFetch<EdicionAsistencia>(`/ediciones/${edicionId}/asistencia`);
}

export function getAsistenciaResumen(): Promise<AsistenciaResumenEdicion[]> {
  return apiFetch<AsistenciaResumenEdicion[]>('/asistencia/resumen');
}
