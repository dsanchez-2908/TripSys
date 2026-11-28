import { createFileRoute } from '@tanstack/react-router';
import { listaEsperaResumenQueryOptions } from '../../../features/lista-espera/lista-espera.queries';
import { ListaEsperaPage } from '../../../features/lista-espera/ListaEsperaPage';

export const Route = createFileRoute('/_app/admin/lista-espera')({
  staticData: { breadcrumb: 'Lista de espera' },
  loader: ({ context }) => context.queryClient.ensureQueryData(listaEsperaResumenQueryOptions),
  component: ListaEsperaPage,
});
