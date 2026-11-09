import { createFileRoute } from '@tanstack/react-router';
import { AlumnoDashboard } from '../../../features/dashboard/AlumnoDashboard';
import { dashboardQueryOptions } from '../../../features/dashboard/dashboard.queries';

export const Route = createFileRoute('/_app/alumno/')({
  staticData: { breadcrumb: 'Dashboard' },
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions),
  component: AlumnoDashboard,
});
