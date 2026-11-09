import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/supervisor/alumnos')({
  staticData: { breadcrumb: 'Alumnos' },
  component: Outlet,
});
