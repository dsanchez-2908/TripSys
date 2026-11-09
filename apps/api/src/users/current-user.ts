import type { Role } from './roles.js';

/** Usuario de la sesión, resuelto desde la BD en cada request. */
export type CurrentUser = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  mustChangePassword: boolean;
  /** Presente solo si el usuario es profesor: con esto se filtran sus ediciones y alumnos. */
  profesorId: number | null;
  /** Presente solo si el usuario es alumno. */
  alumnoId: number | null;
};

export function isRoleOf(user: CurrentUser, ...roles: Role[]): boolean {
  return roles.includes(user.role);
}
