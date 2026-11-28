import { apiFetch } from './http';
import { buildQuery } from './query';

export type ProfesorFilter = {
  /** Búsqueda rápida. */
  search?: string;
  activo?: boolean;
  nombre?: string;
  apellido?: string;
  dni?: string;
  email?: string;
  telefono?: string;
  usuario?: string;
  especialidad?: string;
  /** Fecha de alta (yyyy-MM-dd). */
  altaDesde?: string;
  altaHasta?: string;
  /** Dicta clases en la propuesta/edición. */
  propuestaId?: number;
  edicionId?: number;
};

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

export type CreateProfesorInput = {
  username: string;
  provisionalPassword: string;
  nombre: string;
  apellido: string;
  dni: string | null;
  email: string;
  telefono: string | null;
  especialidad: string | null;
};

export type UpdateProfesorInput = Partial<
  Pick<Profesor, 'nombre' | 'apellido' | 'dni' | 'email' | 'telefono' | 'especialidad' | 'activo'>
>;

export function listProfesores(filter: ProfesorFilter = {}): Promise<Profesor[]> {
  return apiFetch<Profesor[]>(`/profesores${buildQuery(filter)}`);
}

export function createProfesor(input: CreateProfesorInput): Promise<Profesor> {
  return apiFetch<Profesor>('/profesores', { method: 'POST', body: input });
}

export function updateProfesor(id: number, input: UpdateProfesorInput): Promise<Profesor> {
  return apiFetch<Profesor>(`/profesores/${id}`, { method: 'PATCH', body: input });
}

export function resetProfesorPassword(id: number, provisionalPassword: string): Promise<void> {
  return apiFetch<void>(`/profesores/${id}/reset-password`, {
    method: 'POST',
    body: { provisionalPassword },
  });
}
