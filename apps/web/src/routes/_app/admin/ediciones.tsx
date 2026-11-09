import { createFileRoute, Outlet } from '@tanstack/react-router';

export const Route = createFileRoute('/_app/admin/ediciones')({
  staticData: { breadcrumb: 'Ediciones' },
  component: Outlet,
});
