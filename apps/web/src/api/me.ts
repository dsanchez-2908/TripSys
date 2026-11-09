import { apiFetch } from './http';

export type Role = 'ADMINISTRADOR' | 'SUPERVISOR' | 'ALUMNO' | 'PROFESOR' | 'CONTADURIA';

/** Usuario de la sesión: define el portal de inicio y el menú. */
export type Me = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  mustChangePassword: boolean;
  profesorId: number | null;
  alumnoId: number | null;
};

export type LoginInput = { username: string; password: string };
export type ChangePasswordInput = { currentPassword: string; newPassword: string };

/** El guard de rutas resuelve el 401 y el cambio de clave: no usar la redirección global. */
export function getMe(): Promise<Me> {
  return apiFetch<Me>('/me', { handleSession: false });
}

export function login(input: LoginInput): Promise<Me> {
  return apiFetch<Me>('/auth/login', { method: 'POST', body: input, handleSession: false });
}

export function logout(): Promise<void> {
  return apiFetch<void>('/auth/logout', { method: 'POST', handleSession: false });
}

export function changePassword(input: ChangePasswordInput): Promise<void> {
  return apiFetch<void>('/auth/change-password', {
    method: 'POST',
    body: input,
    handleSession: false,
  });
}
