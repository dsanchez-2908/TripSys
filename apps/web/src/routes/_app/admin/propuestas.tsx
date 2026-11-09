import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/admin/propuestas')({
  staticData: { breadcrumb: 'Propuestas' },
  component: Outlet,
});
