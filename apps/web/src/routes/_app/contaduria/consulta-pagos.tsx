import { createFileRoute } from '@tanstack/react-router';
import { ConsultaPagosPage } from '../../../features/pagos/ConsultaPagosPage';

export const Route = createFileRoute('/_app/contaduria/consulta-pagos')({
  staticData: { breadcrumb: 'Consulta de pagos' },
  component: ConsultaPagosPage,
});
