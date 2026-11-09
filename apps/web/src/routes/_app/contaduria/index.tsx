import { createFileRoute } from '@tanstack/react-router';
import { ContaduriaDashboard } from '../../../features/dashboard/ContaduriaDashboard';
import { dashboardQueryOptions } from '../../../features/dashboard/dashboard.queries';

export const Route = createFileRoute('/_app/contaduria/')({
  staticData: { breadcrumb: 'Dashboard' },
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQueryOptions),
  component: ContaduriaDashboard,
});
