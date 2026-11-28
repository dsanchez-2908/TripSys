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

export type NewAlumno = {
  userId: number;
  nombre: string;
  apellido: string;
  dni: string;
  email: string | null;
};

export type AlumnoPatch = Partial<{
  nombre: string;
  apellido: string;
  dni: string;
  nacimiento: string | null;
  nacionalidad: string | null;
  genero: string | null;
  email: string | null;
  telefono: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  pais: string | null;
  foto: string | null;
}>;

export type AlumnoFilter = {
  /** Búsqueda rápida sobre nombre, apellido, documento, email y usuario. */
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
  /** Fecha de alta (yyyy-MM-dd) desde / hasta, inclusive. */
  altaDesde?: string;
  altaHasta?: string;
  /** Con alguna inscripción vigente en esa propuesta / edición. */
  propuestaId?: number;
  edicionId?: number;
};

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

export type Novedad = {
  id: number;
  alumnoId: number;
  userId: number;
  autor: string;
  texto: string;
  createdAt: string;
};

/** Puerto de persistencia del legajo del alumno (`TD_ALUMNOS`, `TD_ALUMNOS_PERFIL`, `TD_ALUMNOS_NOVEDADES`). */
export abstract class AlumnosRepository {
  abstract list(filter: AlumnoFilter): Promise<Alumno[]>;
  abstract findById(id: number): Promise<Alumno | null>;
  abstract findByUserId(userId: number): Promise<Alumno | null>;
  abstract dniExists(dni: string, exceptId?: number): Promise<boolean>;
  abstract create(alumno: NewAlumno): Promise<number>;
  abstract update(id: number, patch: AlumnoPatch): Promise<void>;
  abstract photoKey(id: number): Promise<string | null>;
  abstract getPerfil(id: number): Promise<AlumnoPerfil | null>;
  abstract savePerfil(id: number, perfil: Omit<AlumnoPerfil, 'completadoAt'>, completedAt: Date): Promise<void>;
  abstract markPerfilCompleto(id: number, completo: boolean): Promise<void>;
  abstract listNovedades(id: number): Promise<Novedad[]>;
  abstract addNovedad(id: number, userId: number, texto: string): Promise<void>;
}
