export type Profesor = {
  id: number;
  userId: number;
  username: string;
  nombre: string;
  apellido: string;
  dni: string | null;
  email: string;
  telefono: string | null;
  especialidad: string | null;
  activo: boolean;
  createdAt: string;
};

export type NewProfesor = {
  userId: number;
  nombre: string;
  apellido: string;
  dni: string | null;
  email: string;
  telefono: string | null;
  especialidad: string | null;
};

export type ProfesorPatch = Partial<Omit<NewProfesor, 'userId'> & { activo: boolean }>;

export type ProfesorFilter = { search?: string; activo?: boolean };

/** Puerto de persistencia de profesores (`TD_PROFESORES`). */
export abstract class ProfesoresRepository {
  abstract list(filter: ProfesorFilter): Promise<Profesor[]>;
  abstract findById(id: number): Promise<Profesor | null>;
  abstract create(profesor: NewProfesor): Promise<number>;
  abstract update(id: number, patch: ProfesorPatch): Promise<void>;
}
