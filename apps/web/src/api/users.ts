import { apiFetch } from './http';
import type { Role } from './me';
import { buildQuery } from './query';

export type InternalRole = Extract<Role, 'ADMINISTRADOR' | 'SUPERVISOR' | 'CONTADURIA'>;

export type UserBlockReason = 'PLAZO_CLAVE_VENCIDO';

export type UserView = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  /** ISO 8601: hasta cuándo tiene para elegir la clave definitiva. */
  provisionalExpiresAt: string | null;
  /** `PLAZO_CLAVE_VENCIDO` si lo bloqueó el sistema por no cambiar la clave a tiempo. */
  blockReason: UserBlockReason | null;
  alumnoId: number | null;
  profesorId: number | null;
  /** ISO 8601. */
  lastLoginAt: string | null;
  createdAt: string;
};

export type UserFilter = { role?: Role; search?: string };

export type CreateUserInput = {
  username: string;
  nombre: string;
  apellido: string;
  email: string;
  role: InternalRole;
  provisionalPassword: string;
};

/** Para alumnos y profesores el API solo acepta `active`: lo demás se edita en su legajo. */
export type UpdateUserInput = Partial<Pick<UserView, 'nombre' | 'apellido' | 'email' | 'active'>>;

export function listUsers(filter: UserFilter = {}): Promise<UserView[]> {
  return apiFetch<UserView[]>(`/usuarios${buildQuery(filter)}`);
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
