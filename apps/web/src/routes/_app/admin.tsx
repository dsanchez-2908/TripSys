import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '../../features/session/require-role';

/** Portal del administrador: toda ruta bajo `/admin/...` cuelga de este layout, que verifica el rol. */
export const Route = createFileRoute('/_app/admin')({
  beforeLoad: ({ context }) => requireRole(context.me, 'ADMINISTRADOR'),
  component: Outlet,
});
