import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/contaduria/alumnos')({
  staticData: { breadcrumb: 'Alumnos' },
  component: Outlet,
});
