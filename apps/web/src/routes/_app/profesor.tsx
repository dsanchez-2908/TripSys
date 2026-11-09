import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '../../features/session/require-role';

/** Portal del profesor: toda ruta bajo `/profesor/...` cuelga de este layout, que verifica el rol. */
export const Route = createFileRoute('/_app/profesor')({
  beforeLoad: ({ context }) => requireRole(context.me, 'PROFESOR'),
  component: Outlet,
});
