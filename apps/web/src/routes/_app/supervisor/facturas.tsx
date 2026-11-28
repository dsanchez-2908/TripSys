import { createFileRoute } from '@tanstack/react-router';
import { FacturasPage } from '../../../features/facturas/FacturasPage';

export const Route = createFileRoute('/_app/supervisor/facturas')({
  staticData: { breadcrumb: 'Facturas' },
  component: FacturasPage,
});
