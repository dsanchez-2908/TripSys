import { createFileRoute, Outlet } from '@tanstack/react-router';
import { requireRole } from '../../features/session/require-role';

/** Portal de contaduría: toda ruta bajo `/contaduria/...` cuelga de este layout, que verifica el rol. */
export const Route = createFileRoute('/_app/contaduria')({
  beforeLoad: ({ context }) => requireRole(context.me, 'CONTADURIA'),
  component: Outlet,
});
