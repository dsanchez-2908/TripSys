import { createFileRoute } from '@tanstack/react-router';
import { propuestasQueryOptions } from '../../../../features/propuestas/propuestas.queries';
import { PropuestasPage } from '../../../../features/propuestas/PropuestasPage';

export const Route = createFileRoute('/_app/admin/propuestas/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(propuestasQueryOptions),
  component: PropuestasPage,
});
