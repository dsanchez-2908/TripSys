import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { LinkButton } from '../../components/LinkButton';
import { ReasonDialog } from '../../components/ReasonDialog';
import { listTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { PagoDetailPanel } from './PagoDetailPanel';
import { pagoQueryOptions } from './pagos.queries';

/**
 * Destino del link del email de pagos: muestra el pago y deja confirmarlo o rechazarlo.
 * Abrir el link nunca aprueba nada: hay que apretar el botón.
 */
export function ValidarPagoPage({ id }: { id: number }) {
  const { role } = useMe();
  const { data: pago } = useSuspenseQuery(pagoQueryOptions(id));

  return (
    <Stack spacing={3} sx={{ maxWidth: 760 }}>
      {pago.estado === 'PENDIENTE' ? (
        <Alert severity="info">Revisá el comprobante y confirmá o rechazá el pago.</Alert>
      ) : (
        <Alert severity="success">Este pago ya fue validado.</Alert>
      )}
      <PagoDetailPanel pago={pago} />
      <div>
        <LinkButton to={listTo(role, 'pagos')} variant="outlined">
          Ir a pagos
        </LinkButton>
      </div>
      <ReasonDialog />
    </Stack>
  );
}
