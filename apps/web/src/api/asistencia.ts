import { apiFetch } from './http';
import type {
  ClaseContext,
  ClaseRoster,
  EstadoAsistencia,
  RegistroAsistencia,
} from './portal-profesor';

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

export type ClaseAsistenciaEstado = 'CARGADA' | 'PENDIENTE' | 'HOY' | 'FUTURA' | 'NO_REQUERIDA';

export type ClaseAsistenciaItem = {
  clase: ClaseContext;
  estado: ClaseAsistenciaEstado;
  registrados: number;
  esperados: number;
};

export type ClasePendiente = {
  claseId: number;
  edicionId: number;
  edicion: string;
  propuesta: string;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  esperados: number;
};

export type ProfesorPendiente = {
  profesorId: number;
  profesor: string;
  pendientes: number;
  /** Fecha de la clase pendiente mÃ¡s antigua. */
  desde: string;
};

export type AsistenciaPendientes = {
  totalClases: number;
  profesores: (ProfesorPendiente & { clases: ClasePendiente[] })[];
};

export function getAsistenciaPendientes(): Promise<AsistenciaPendientes> {
  return apiFetch<AsistenciaPendientes>('/asistencia/pendientes');
}

export function listClasesAsistencia(edicionId: number): Promise<ClaseAsistenciaItem[]> {
  return apiFetch<ClaseAsistenciaItem[]>(`/ediciones/${edicionId}/clases-asistencia`);
}

/** Administración y Supervisión corrigen en cualquier momento; alcanza con enviar lo modificado. */
export function getClaseRoster(claseId: number): Promise<ClaseRoster> {
  return apiFetch<ClaseRoster>(`/clases/${claseId}/asistencia`);
}

export function saveClaseAsistencia(
  claseId: number,
  registros: RegistroAsistencia[],
): Promise<ClaseRoster> {
  return apiFetch<ClaseRoster>(`/clases/${claseId}/asistencia`, {
    method: 'PUT',
    body: { registros },
  });
}

export function listEstadosAsistenciaCatalogo(): Promise<EstadoAsistencia[]> {
  return apiFetch<EstadoAsistencia[]>('/catalogos/estados-asistencia');
}
