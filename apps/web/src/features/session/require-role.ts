import { redirect } from '@tanstack/react-router';
import type { Me, Role } from '../../api/me';

/** Para el `beforeLoad` de cada portal por rol: si el rol no coincide, lleva a `/no-access`. */
export function requireRole(me: Me, ...roles: Role[]): void {
  if (!roles.includes(me.role)) throw redirect({ to: '/no-access' });
}
