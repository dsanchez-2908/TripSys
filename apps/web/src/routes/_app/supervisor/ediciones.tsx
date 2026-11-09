import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/supervisor/ediciones')({
  staticData: { breadcrumb: 'Ediciones' },
  component: Outlet,
});
