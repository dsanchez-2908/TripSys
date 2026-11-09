import { createFileRoute } from '@tanstack/react-router';
import { CuotasVencidasPage } from '../../../features/pagos/CuotasVencidasPage';
import { cuotasVencidasQueryOptions } from '../../../features/pagos/pagos.queries';

export const Route = createFileRoute('/_app/contaduria/cuotas-vencidas')({
  staticData: { breadcrumb: 'Cuotas vencidas' },
  loader: ({ context }) => context.queryClient.ensureQueryData(cuotasVencidasQueryOptions),
  component: CuotasVencidasPage,
});
