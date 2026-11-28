import type { Role } from '../../api/me';
import type { UserView } from '../../api/users';
import { INTERNAL_ROLES } from './users.schema';

/** Un usuario no puede desactivarse a sí mismo (perdería el acceso). */
export function canToggleActive(user: UserView, currentUserId: number): boolean {
  return user.id !== currentUserId;
}

/** Nombre, apellido y email solo se editan acá en los usuarios internos; alumnos y profesores, en su legajo. */
export const isInternalRole = (role: Role): boolean =>
  (INTERNAL_ROLES as readonly string[]).includes(role);
