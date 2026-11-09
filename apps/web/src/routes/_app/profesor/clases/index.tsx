import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { ProximasClasesPage } from '../../../../features/portal-profesor/ProximasClasesPage';
import { proximasClasesQueryOptions } from '../../../../features/portal-profesor/profesor.queries';

const DEFAULT_LIMIT = 20;

export const Route = createFileRoute('/_app/profesor/clases/')({
  validateSearch: z.object({ limite: z.coerce.number().int().min(1).max(50).optional() }),
  loaderDeps: ({ search }) => ({ limite: search.limite ?? DEFAULT_LIMIT }),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(proximasClasesQueryOptions(deps.limite)),
  component: ClasesRoute,
});

function ClasesRoute() {
  const { limite } = Route.useSearch();
  return <ProximasClasesPage limite={limite ?? DEFAULT_LIMIT} />;
}
