import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de «Propuestas»: aporta la miga de pan al listado y al detalle. */
export const Route = createFileRoute('/_app/alumno/propuestas')({
  staticData: { breadcrumb: 'Propuestas' },
  component: Outlet,
});
