import { createFileRoute } from '@tanstack/react-router';
import { SupervisorDashboard } from '../../../features/dashboard/SupervisorDashboard';
import { dashboardQueryOptions } from '../../../features/dashboard/dashboard.queries';

export const Route = createFileRoute('/_app/supervisor/')({
  staticData: { breadcrumb: 'Dashboard' },
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions),
  component: SupervisorDashboard,
});
