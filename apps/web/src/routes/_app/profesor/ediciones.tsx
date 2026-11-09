import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de «Mis ediciones»: aporta la miga de pan al listado y al detalle. */
export const Route = createFileRoute('/_app/profesor/ediciones')({
  staticData: { breadcrumb: 'Mis ediciones' },
  component: Outlet,
});
