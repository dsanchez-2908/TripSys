import { createFileRoute } from '@tanstack/react-router';
import { ProfesorDashboard } from '../../../features/dashboard/ProfesorDashboard';
import { dashboardQueryOptions } from '../../../features/dashboard/dashboard.queries';

export const Route = createFileRoute('/_app/profesor/')({
  staticData: { breadcrumb: 'Dashboard' },
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions),
  component: ProfesorDashboard,
});
