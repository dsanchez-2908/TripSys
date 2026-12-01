import { createFileRoute } from '@tanstack/react-router';
import { pendingConsultasQueryOptions } from '../../../features/consultas/consultas.queries';
import { ConsultasPage } from '../../../features/consultas/ConsultasPage';

export const Route = createFileRoute('/_app/supervisor/consultas')({
  staticData: { breadcrumb: 'Consultas' },
  loader: ({ context }) => context.queryClient.prefetchQuery(pendingConsultasQueryOptions),
  component: ConsultasPage,
});
