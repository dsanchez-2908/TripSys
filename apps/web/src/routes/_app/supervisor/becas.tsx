import { createFileRoute } from '@tanstack/react-router';
import { pendingSolicitudesBecaQueryOptions } from '../../../features/becas/becas.queries';
import { SolicitudesBecaPage } from '../../../features/becas/SolicitudesBecaPage';

export const Route = createFileRoute('/_app/supervisor/becas')({
  staticData: { breadcrumb: 'Solicitudes de beca' },
  loader: ({ context }) => context.queryClient.prefetchQuery(pendingSolicitudesBecaQueryOptions),
  component: SolicitudesBecaPage,
});
