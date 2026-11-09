import type { UserView } from '../../api/users';

/** Un usuario no puede desactivarse a sí mismo (perdería el acceso). */
export function canToggleActive(user: UserView, currentUserId: number): boolean {
  return user.id !== currentUserId;
}
