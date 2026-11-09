import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '../../features/session/require-role';

/** Portal del supervisor: toda ruta bajo `/supervisor/...` cuelga de este layout, que verifica el rol. */
export const Route = createFileRoute('/_app/supervisor')({
  beforeLoad: ({ context }) => requireRole(context.me, 'SUPERVISOR'),
  component: Outlet,
});
