import { createFileRoute } from '@tanstack/react-router';
import type { Pago } from '../../api/pagos';
import { pagoQueryOptions } from '../../features/pagos/pagos.queries';
import { ValidarPagoPage } from '../../features/pagos/ValidarPagoPage';
import { requireRole } from '../../features/session/require-role';
import { idParams } from '../../lib/route-params';

/**
 * Destino del link del email de pagos pendientes: fuera de los portales por rol, para
 * Administración y Contaduría. Mostrar el pago no lo aprueba: hay que confirmarlo con el botón.
 */
export const Route = createFileRoute('/_app/pagos/$id/validar')({
  params: idParams,
  staticData: { breadcrumb: (pago: Pago) => `Validar pago #${pago.id}` },
  beforeLoad: ({ context }) => requireRole(context.me, 'ADMINISTRADOR', 'CONTADURIA'),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(pagoQueryOptions(params.id)),
  component: () => <ValidarPagoPage id={Route.useParams().id} />,
});
