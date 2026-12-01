import { apiFetch } from './http';
import type { Inscripcion } from './inscripciones';
import { buildQuery } from './query';

export type AlumnoEstado = 'ACTIVO' | 'INACTIVO';

export type Alumno = {
  id: number;
  userId: number;
  username: string;
  nombre: string;
  apellido: string;
  dni: string;
  nacimiento: string | null;
  nacionalidad: string | null;
  genero: string | null;
  tieneFoto: boolean;
  email: string | null;
  telefono: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  pais: string | null;
  perfilCompleto: boolean;
  /** Derivado de las inscripciones; nunca se carga a mano. */
  estado: AlumnoEstado;
  createdAt: string;
};

export type CreateAlumnoInput = {
  username: string;
  provisionalPassword: string;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
};

export type UpdateAlumnoInput = Partial<
  Pick<
    Alumno,
    | 'nombre'
    | 'apellido'
    | 'dni'
    | 'nacimiento'
    | 'nacionalidad'
    | 'genero'
    | 'email'
    | 'telefono'
    | 'domicilio'
    | 'localidad'
    | 'provincia'
    | 'pais'
  >
>;

export type AlumnoPerfil = {
  institucion: string | null;
  carrera: string | null;
  estadoAvance: string | null;
  estudiosPrevios: string | null;
  experienciaLaboral: string | null;
  intereses: string | null;
  otrosDatos: string | null;
  completadoAt: string | null;
};

export type AlumnoPerfilInput = Omit<AlumnoPerfil, 'completadoAt'>;

export type Novedad = {
  id: number;
  alumnoId: number;
  userId: number;
  autor: string;
  texto: string;
  createdAt: string;
};

export type Trayectoria = {
  activas: Inscripcion[];
  enEspera: Inscripcion[];
  finalizadas: Inscripcion[];
  incompletas: Inscripcion[];
  canceladas: Inscripcion[];
};

export type AsistenciaAlumnoRegistro = {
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

export type AsistenciasDeAlumno = {
  registros: AsistenciaAlumnoRegistro[];
  faltasTotales: number;
  porEdicion: { edicionId: number; edicion: string; faltas: number }[];
};

export const alumnoPhotoUrl = (id: number, version?: string) =>
  `/api/alumnos/${id}/foto${version ? `?v=${encodeURIComponent(version)}` : ''}`;

export type AlumnoFilter = {
  /** Búsqueda rápida. */
  search?: string;
  estado?: AlumnoEstado;
  nombre?: string;
  apellido?: string;
  dni?: string;
  email?: string;
  usuario?: string;
  telefono?: string;
  localidad?: string;
  provincia?: string;
  pais?: string;
  nacionalidad?: string;
  genero?: string;
  perfilCompleto?: boolean;
  /** Fecha de alta (yyyy-MM-dd). */
  altaDesde?: string;
  altaHasta?: string;
  /** Con inscripción vigente en la propuesta/edición. */
  propuestaId?: number;
  edicionId?: number;
};

export function listAlumnos(filter: AlumnoFilter = {}): Promise<Alumno[]> {
  return apiFetch<Alumno[]>(`/alumnos${buildQuery(filter)}`);
}

/** Descarga del Excel con los mismos filtros del listado (se abre como URL: la cookie viaja sola). */
export const alumnosExportUrl = (filter: AlumnoFilter = {}) => `/api/alumnos/export${buildQuery(filter)}`;

export function getAlumno(id: number): Promise<Alumno> {
  return apiFetch<Alumno>(`/alumnos/${id}`);
}

export function createAlumno(input: CreateAlumnoInput): Promise<Alumno> {
  return apiFetch<Alumno>('/alumnos', { method: 'POST', body: input });
}

export function updateAlumno(id: number, input: UpdateAlumnoInput): Promise<Alumno> {
  return apiFetch<Alumno>(`/alumnos/${id}`, { method: 'PATCH', body: input });
}

export function resetAlumnoPassword(id: number, provisionalPassword: string): Promise<void> {
  return apiFetch<void>(`/alumnos/${id}/reset-password`, {
    method: 'POST',
    body: { provisionalPassword },
  });
}

export function getAlumnoPerfil(id: number): Promise<AlumnoPerfil> {
  return apiFetch<AlumnoPerfil>(`/alumnos/${id}/perfil`);
}

export function saveAlumnoPerfil(id: number, input: AlumnoPerfilInput): Promise<AlumnoPerfil> {
  return apiFetch<AlumnoPerfil>(`/alumnos/${id}/perfil`, { method: 'PUT', body: input });
}

export function getTrayectoria(id: number): Promise<Trayectoria> {
  return apiFetch<Trayectoria>(`/alumnos/${id}/trayectoria`);
}

export function getAsistenciasDeAlumno(id: number): Promise<AsistenciasDeAlumno> {
  return apiFetch<AsistenciasDeAlumno>(`/alumnos/${id}/asistencias`);
}

export function listNovedades(id: number): Promise<Novedad[]> {
  return apiFetch<Novedad[]>(`/alumnos/${id}/novedades`);
}

export function addNovedad(id: number, texto: string): Promise<Novedad[]> {
  return apiFetch<Novedad[]>(`/alumnos/${id}/novedades`, { method: 'POST', body: { texto } });
}

export function uploadAlumnoFoto(id: number, file: File): Promise<Alumno> {
  const body = new FormData();
  body.append('file', file);
  return apiFetch<Alumno>(`/alumnos/${id}/foto`, { method: 'POST', body });
}
