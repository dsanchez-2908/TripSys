import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '../../features/session/require-role';

/** Portal del alumno: toda ruta bajo `/alumno/...` cuelga de este layout, que verifica el rol. */
export const Route = createFileRoute('/_app/alumno')({
  beforeLoad: ({ context }) => requireRole(context.me, 'ALUMNO'),
  component: Outlet,
});
