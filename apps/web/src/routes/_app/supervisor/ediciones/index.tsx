import { createFileRoute } from '@tanstack/react-router';
import { edicionesQueryOptions } from '../../../../features/ediciones/ediciones.queries';
import { EdicionesPage } from '../../../../features/ediciones/EdicionesPage';

export const Route = createFileRoute('/_app/supervisor/ediciones/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(edicionesQueryOptions),
  component: EdicionesPage,
});
