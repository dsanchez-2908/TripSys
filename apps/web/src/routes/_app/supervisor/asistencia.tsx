import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/supervisor/asistencia')({
  staticData: { breadcrumb: 'Asistencia' },
  component: Outlet,
});
