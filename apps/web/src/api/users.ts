import { apiFetch } from './http';
import type { Role } from './me';

export type InternalRole = Extract<Role, 'ADMINISTRADOR' | 'SUPERVISOR' | 'CONTADURIA'>;

export type UserView = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  /** ISO 8601. */
  lastLoginAt: string | null;
  createdAt: string;
};

export type CreateUserInput = {
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: InternalRole;
  provisionalPassword: string;
};

export type UpdateUserInput = Partial<Pick<UserView, 'nombre' | 'apellido' | 'email' | 'active'>>;

export function listUsers(): Promise<UserView[]> {
  return apiFetch<UserView[]>('/usuarios');
}

export function createUser(input: CreateUserInput): Promise<UserView> {
  return apiFetch<UserView>('/usuarios', { method: 'POST', body: input });
}

export function updateUser(id: number, input: UpdateUserInput): Promise<UserView> {
  return apiFetch<UserView>(`/usuarios/${id}`, { method: 'PATCH', body: input });
}

export function resetUserPassword(id: number, provisionalPassword: string): Promise<void> {
  return apiFetch<void>(`/usuarios/${id}/reset-password`, {
    method: 'POST',
    body: { provisionalPassword },
  });
}
