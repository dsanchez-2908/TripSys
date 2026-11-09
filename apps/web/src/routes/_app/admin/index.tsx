import { createFileRoute } from '@tanstack/react-router';
import { AdminDashboard } from '../../../features/dashboard/AdminDashboard';
import { dashboardQueryOptions } from '../../../features/dashboard/dashboard.queries';

export const Route = createFileRoute('/_app/admin/')({
  staticData: { breadcrumb: 'Dashboard' },
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions),
  component: AdminDashboard,
});
