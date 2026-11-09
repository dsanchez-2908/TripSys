import { apiFetch } from './http';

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

export function listProfesores(): Promise<Profesor[]> {
  return apiFetch<Profesor[]>('/profesores');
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
