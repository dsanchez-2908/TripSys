import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/admin/asistencia')({
  staticData: { breadcrumb: 'Asistencia' },
  component: Outlet,
});
