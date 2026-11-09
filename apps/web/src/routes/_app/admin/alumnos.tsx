import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/admin/alumnos')({
  staticData: { breadcrumb: 'Alumnos' },
  component: Outlet,
});
