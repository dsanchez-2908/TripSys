import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { createLink } from '@tanstack/react-router';
import { Check, FileDown, X } from 'lucide-react';
import { facturaUrl, type Pago } from '../../api/pagos';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FieldList } from '../../components/FieldList';
import { ReasonDialog } from '../../components/ReasonDialog';
import { SectionCard } from '../../components/SectionCard';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { BecaImporte } from '../becas/BecaImporte';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { FacturaEstadoChip, PagoEstadoChip } from '../status/StatusChips';
import { ComprobanteViewer } from './ComprobanteViewer';
import { facturasQueryOptions, useApprovePago, useRejectPago } from './pagos.queries';
import { canValidatePago } from './pagos.rules';

const RouterLink = createLink(Link);

/** Solicitud de factura del pago (si la hay): se busca en el listado de facturas por `pagoId`. */
function FacturaInfo({ pago }: { pago: Pago }) {
  const { data } = useQuery(facturasQueryOptions());
  const factura = data?.find((item) => item.pagoId === pago.id);
  if (!pago.solicitaFactura) return null;

  return (
    <SectionCard title="Solicitud de factura">
      <Stack spacing={2}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
          <FacturaEstadoChip estado={pago.facturaEstado} />
          {pago.facturaDisponible && (
            <Button
              size="small"
              variant="outlined"
              component="a"
              href={facturaUrl(pago.id)}
              target="_blank"
              rel="noopener noreferrer"
              startIcon={<FileDown size={14} />}
            >
              Ver / descargar factura
            </Button>
          )}
        </Stack>
        {!factura ? (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            El alumno pidió factura. Los datos se muestran en la sección Facturas.
          </Typography>
        ) : (
          <FieldList
            items={[
              { label: 'Razón social', value: factura.razonSocial },
              { label: 'Documento', value: `${factura.tipoDocumento} ${factura.numeroDocumento}` },
              { label: 'Condición fiscal', value: factura.condicionFiscal },
              { label: 'Tipo de comprobante', value: factura.tipoComprobante },
              { label: 'Domicilio fiscal', value: factura.domicilioFiscal, wide: true },
              { label: 'Email de facturación', value: factura.emailFacturacion },
              {
                label: 'Archivo',
                value: factura.archivoDisponible
                  ? `${factura.archivoNombre ?? 'Factura'} · ${formatDate(factura.archivoAt)}`
                  : 'Todavía no se subió',
              },
              { label: 'Observación', value: factura.observacion, wide: true },
            ]}
          />
        )}
      </Stack>
    </SectionCard>
  );
}

type PagoDetailPanelProps = {
  pago: Pago;
  /** Se ejecuta tras aprobar o rechazar (por ejemplo, para cerrar el drawer). */
  onValidated?: () => void;
};

/** Detalle de un pago con su comprobante y, si el rol puede, los botones Aprobar / Rechazar. */
export function PagoDetailPanel({ pago, onValidated }: PagoDetailPanelProps) {
  const { role } = useMe();
  const approve = useApprovePago();
  const reject = useRejectPago();
  const canValidate = canValidatePago(role, pago);

  const onApprove = async () => {
    const confirmed = await ConfirmDialog.call({
      title: 'Aprobar pago',
      message: `Vas a confirmar el pago de ${formatMoney(pago.importe)} de ${pago.alumno}. Esta acción no se puede deshacer.`,
      confirmLabel: 'Aprobar',
    });
    if (!confirmed) return;
    approve.mutate(pago.id, {
      onSuccess: () => {
        notify.success('Pago aprobado.');
        onValidated?.();
      },
      onError: (error) => notify.error(error.message),
    });
  };

  const onReject = () =>
    ReasonDialog.call({
      title: 'Rechazar pago',
      description: 'El alumno va a ver el motivo para poder informar el pago de nuevo.',
      label: 'Motivo del rechazo',
      submitLabel: 'Rechazar pago',
      destructive: true,
      successMessage: 'Pago rechazado.',
      run: async (motivo) => {
        await reject.mutateAsync({ id: pago.id, motivo });
        onValidated?.();
      },
    });

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack spacing={0.5}>
          <Typography component="div" sx={{ fontSize: 28, fontWeight: 700, lineHeight: 1.1 }}>
            <BecaImporte importe={pago.importe} importeOriginal={pago.cuotaImporteOriginal} />
          </Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
            Pago #{pago.id}
            {pago.registradoManual ? ' · Registrado manualmente' : ''}
          </Typography>
        </Stack>
        <PagoEstadoChip estado={pago.estado} />
      </Stack>

      {canValidate && (
        <Stack direction="row" spacing={1}>
          <Button
            variant="contained"
            startIcon={<Check size={16} />}
            onClick={onApprove}
            disabled={approve.isPending}
          >
            Aprobar
          </Button>
          <Button color="error" variant="outlined" startIcon={<X size={16} />} onClick={onReject}>
            Rechazar
          </Button>
        </Stack>
      )}

      {pago.estado === 'RECHAZADO' && pago.motivoRechazo && (
        <Alert severity="error">Motivo del rechazo: {pago.motivoRechazo}</Alert>
      )}

      <SectionCard title="Datos del pago">
        <FieldList
          items={[
            {
              label: 'Alumno',
              value: (
                <RouterLink to={detailTo(role, 'alumnos')} params={{ id: pago.alumnoId }} underline="hover">
                  {pago.alumno}
                </RouterLink>
              ),
            },
            { label: 'DNI', value: pago.dni },
            { label: 'Propuesta', value: pago.propuesta },
            { label: 'Edición', value: pago.edicion },
            { label: 'Cuota', value: pago.concepto ?? (pago.cuotaNumero !== null ? `Cuota ${pago.cuotaNumero}` : 'Sin cuota asociada') },
            { label: 'Medio de pago', value: pago.medioPago },
            { label: 'Fecha del pago', value: formatDate(pago.fecha) },
            { label: 'Informado', value: formatDateTime(pago.createdAt) },
            { label: 'Validado por', value: pago.validadoPor },
            { label: 'Fecha de validación', value: pago.validacionAt ? formatDateTime(pago.validacionAt) : null },
          ]}
        />
      </SectionCard>

      <SectionCard title="Comprobante">
        {pago.tieneComprobante ? (
          <ComprobanteViewer pagoId={pago.id} nombre={pago.comprobanteNombre} />
        ) : (
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Este pago no tiene comprobante adjunto.
          </Typography>
        )}
      </SectionCard>

      <FacturaInfo pago={pago} />
    </Stack>
  );
}
