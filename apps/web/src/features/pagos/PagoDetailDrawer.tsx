import { useQuery } from '@tanstack/react-query';
import { DetailDrawer } from '../../components/DetailDrawer';
import { LoadingScreen } from '../../components/LoadingScreen';
import { ReasonDialog } from '../../components/ReasonDialog';
import { PagoDetailPanel } from './PagoDetailPanel';
import { pagoQueryOptions } from './pagos.queries';

type PagoDetailDrawerProps = {
  pagoId: number | null;
  onClose: () => void;
};

/** Drawer con el detalle de un pago; carga el pago por id (siempre fresco tras validar). */
export function PagoDetailDrawer({ pagoId, onClose }: PagoDetailDrawerProps) {
  const { data: pago, error } = useQuery({ ...pagoQueryOptions(pagoId ?? 0), enabled: pagoId !== null });

  return (
    <>
      <DetailDrawer
        open={pagoId !== null}
        onClose={onClose}
        title="Detalle del pago"
        subtitle={pago ? `${pago.alumno} · ${pago.propuesta}` : undefined}
        width={640}
      >
        {pago ? (
          <PagoDetailPanel pago={pago} onValidated={onClose} />
        ) : error ? (
          <p>{error.message}</p>
        ) : (
          <LoadingScreen variant="inline" />
        )}
      </DetailDrawer>
      <ReasonDialog />
    </>
  );
}
