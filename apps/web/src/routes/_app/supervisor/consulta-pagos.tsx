import { createFileRoute } from '@tanstack/react-router';
import { ConsultaPagosPage } from '../../../features/pagos/ConsultaPagosPage';

export const Route = createFileRoute('/_app/supervisor/consulta-pagos')({
  staticData: { breadcrumb: 'Consulta de pagos' },
  component: ConsultaPagosPage,
});
