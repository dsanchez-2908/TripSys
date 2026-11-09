import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/supervisor/propuestas')({
  staticData: { breadcrumb: 'Propuestas' },
  component: Outlet,
});
