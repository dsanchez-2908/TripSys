import { createFileRoute } from '@tanstack/react-router';
import { PagosPage } from '../../../features/pagos/PagosPage';

export const Route = createFileRoute('/_app/contaduria/pagos')({
  staticData: { breadcrumb: 'Pagos' },
  component: PagosPage,
});
