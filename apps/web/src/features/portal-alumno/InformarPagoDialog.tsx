import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { Paperclip } from 'lucide-react';
import { useRef, useState } from 'react';
import { createCallable } from 'react-call';
import type { CuotaPendiente, FacturaInput } from '../../api/portal-alumno';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import Dialog from '../../components/Dialog';
import { FormDateField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { formatDate, formatMoney } from '../../lib/format';
import { todayIso } from '../../lib/schedule';
import {
  condicionesFiscalesQueryOptions,
  mediosPagoQueryOptions,
  useInformarPago,
} from './alumno.queries';
import {
  comprobanteError,
  informarPagoSchema,
  parseImporte,
  TIPOS_COMPROBANTE,
  TIPOS_DOCUMENTO,
} from './pagos.schema';
import { hasManualMedios, esTransferencia, informableMedios } from './portal-alumno.rules';
import { DatosTransferenciaBox } from './DatosTransferencia';

type InformarPagoProps = {
  /** Cuotas que se pueden informar (sin pago en validación). */
  cuotas: CuotaPendiente[];
  /** Cuota preseleccionada. */
  cuotaId?: number;
};

function cuotaLabel(cuota: CuotaPendiente): string {
  const beca = cuota.importeOriginal !== null ? ' · con beca' : '';
  return `${cuota.propuesta} · ${cuota.edicion} — ${cuota.concepto} (vence ${formatDate(cuota.vencimiento)}) ${formatMoney(cuota.importe)}${beca}`;
}

function InformarPagoForm({ cuotas, cuotaId, onDone }: InformarPagoProps & { onDone: () => void }) {
  const inform = useInformarPago();
  const medios = useQuery(mediosPagoQueryOptions);
  const condiciones = useQuery(condicionesFiscalesQueryOptions);
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const initial = cuotas.find((cuota) => cuota.id === cuotaId) ?? cuotas[0];
  const informables = informableMedios(medios.data ?? []);

  const form = useForm({
    defaultValues: {
      cuotaId: initial ? String(initial.id) : '',
      medioPagoId: '',
      importe: initial ? String(initial.importe) : '',
      fecha: todayIso(),
      solicitaFactura: 'no' as 'no' | 'si',
      tipoComprobante: '',
      razonSocial: '',
      tipoDocumento: 'DNI' as (typeof TIPOS_DOCUMENTO)[number],
      numeroDocumento: '',
      condicionFiscalId: '',
      domicilioFiscal: '',
      emailFacturacion: '',
    },
    validators: { onChange: informarPagoSchema },
    onSubmit: ({ value }) => {
      const input = informarPagoSchema.parse(value);
      const cuota = cuotas.find((item) => item.id === Number(input.cuotaId));
      const medio = informables.find((item) => item.id === Number(input.medioPagoId));
      if (!cuota || !medio) return;

      const problem = comprobanteError(file, medio.requiereComprobante);
      setFileError(problem);
      if (problem) return;

      const factura: FacturaInput | null =
        input.solicitaFactura === 'si'
          ? {
              tipoComprobante: input.tipoComprobante || null,
              razonSocial: input.razonSocial,
              tipoDocumento: input.tipoDocumento,
              numeroDocumento: input.numeroDocumento,
              condicionFiscalId: input.condicionFiscalId ? Number(input.condicionFiscalId) : null,
              domicilioFiscal: input.domicilioFiscal || null,
              emailFacturacion: input.emailFacturacion || null,
            }
          : null;

      inform.mutate(
        {
          inscripcionId: cuota.inscripcionId,
          cuotaId: cuota.id,
          medioPagoId: medio.id,
          importe: parseImporte(input.importe),
          fecha: input.fecha,
          comprobante: file,
          factura,
        },
        {
          onSuccess: () => {
            notify.success('Pago informado. Administración lo va a validar a la brevedad.');
            onDone();
          },
        },
      );
    },
  });

  if (cuotas.length === 0) {
    return (
      <>
        <DialogContent>
          <Alert severity="info">
            No tenés cuotas pendientes para informar: o ya están pagas o tienen un pago esperando
            validación.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onDone}>
            Cerrar
          </Button>
        </DialogActions>
      </>
    );
  }

  if (medios.isPending || condiciones.isPending) {
    return (
      <>
        <DialogContent sx={{ display: 'grid', placeItems: 'center', minHeight: 200 }}>
          <CircularProgress size={28} />
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onDone}>
            Cancelar
          </Button>
        </DialogActions>
      </>
    );
  }

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
      sx={{ display: 'contents' }}
    >
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <ApiErrorAlert error={inform.error ?? medios.error ?? condiciones.error} />
          <Alert severity="info" icon={false}>
            Los pagos en efectivo o con tarjeta se hacen en persona en la Escuela y Administración
            los registra por vos: no hace falta informarlos acá.
          </Alert>
          <form.Field
            name="cuotaId"
            listeners={{
              onChange: ({ value }) => {
                const cuota = cuotas.find((item) => item.id === Number(value));
                if (cuota) form.setFieldValue('importe', String(cuota.importe));
              },
            }}
          >
            {(field) => (
              <FormSelectField
                field={field}
                label="Cuota"
                required
                options={cuotas.map((cuota) => ({ value: String(cuota.id), label: cuotaLabel(cuota) }))}
              />
            )}
          </form.Field>
          <form.Field name="medioPagoId">
            {(field) => (
              <FormSelectField
                field={field}
                label="Medio de pago"
                required
                options={informables.map((medio) => ({ value: String(medio.id), label: medio.nombre }))}
                helperText={
                  hasManualMedios(medios.data ?? [])
                    ? 'Transferencia, depósito u otros medios con comprobante.'
                    : undefined
                }
              />
            )}
          </form.Field>
          <form.Subscribe selector={(state) => state.values.medioPagoId}>
            {(medioId) =>
              esTransferencia(informables.find((item) => item.id === Number(medioId))) && (
                <DatosTransferenciaBox />
              )
            }
          </form.Subscribe>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <form.Field name="importe">
              {(field) => (
                <FormTextField
                  field={field}
                  label="Importe pagado (ARS)"
                  required
                  slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                />
              )}
            </form.Field>
            <form.Field name="fecha">
              {(field) => <FormDateField field={field} label="Fecha del pago" required />}
            </form.Field>
          </Stack>

          <form.Subscribe selector={(state) => state.values.medioPagoId}>
            {(medioId) => {
              const medio = informables.find((item) => item.id === Number(medioId));
              return (
                <Box>
                  <Typography sx={{ mb: 0.5, fontSize: 13, fontWeight: 500 }}>
                    Comprobante (PDF, JPG o PNG)
                    {medio?.requiereComprobante && (
                      <Typography component="span" aria-hidden sx={{ color: 'error.main', ml: 0.25 }}>
                        *
                      </Typography>
                    )}
                  </Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Button
                      variant="outlined"
                      startIcon={<Paperclip size={16} />}
                      onClick={() => fileInput.current?.click()}
                    >
                      {file ? 'Cambiar archivo' : 'Adjuntar archivo'}
                    </Button>
                    <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary', minWidth: 0 }}>
                      {file?.name ?? 'Ningún archivo seleccionado'}
                    </Typography>
                  </Stack>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    hidden
                    onChange={(event) => {
                      const selected = event.target.files?.[0] ?? null;
                      event.target.value = '';
                      setFile(selected);
                      setFileError(comprobanteError(selected, false));
                    }}
                  />
                  {fileError && (
                    <Typography role="alert" sx={{ mt: 0.5, fontSize: 12, color: 'error.main' }}>
                      {fileError}
                    </Typography>
                  )}
                </Box>
              );
            }}
          </form.Subscribe>

          <form.Field name="solicitaFactura">
            {(field) => (
              <FormControl>
                <Typography id="factura-label" sx={{ fontSize: 13, fontWeight: 500 }}>
                  ¿Solicitás factura?
                </Typography>
                <RadioGroup
                  row
                  aria-labelledby="factura-label"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value as 'no' | 'si')}
                >
                  <FormControlLabel value="no" control={<Radio size="small" />} label="No" />
                  <FormControlLabel value="si" control={<Radio size="small" />} label="Sí" />
                </RadioGroup>
              </FormControl>
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.solicitaFactura}>
            {(solicita) =>
              solicita === 'si' && (
                <Stack spacing={2.5}>
                  <Typography variant="h4" sx={{ fontSize: 14 }}>
                    Datos de facturación
                  </Typography>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <form.Field name="tipoComprobante">
                      {(field) => (
                        <FormSelectField
                          field={field}
                          label="Tipo de comprobante"
                          options={[
                            { value: '', label: 'A definir por Contaduría' },
                            ...TIPOS_COMPROBANTE.map((tipo) => ({ value: tipo, label: tipo })),
                          ]}
                        />
                      )}
                    </form.Field>
                    <form.Field name="condicionFiscalId">
                      {(field) => (
                        <FormSelectField
                          field={field}
                          label="Condición fiscal"
                          options={[
                            { value: '', label: 'Sin indicar' },
                            ...(condiciones.data ?? [])
                              .filter((item) => item.activo)
                              .map((item) => ({ value: String(item.id), label: item.nombre })),
                          ]}
                        />
                      )}
                    </form.Field>
                  </Stack>
                  <form.Field name="razonSocial">
                    {(field) => <FormTextField field={field} label="Razón social o titular" required />}
                  </form.Field>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <form.Field name="tipoDocumento">
                      {(field) => (
                        <FormSelectField
                          field={field}
                          label="Tipo de documento"
                          required
                          options={TIPOS_DOCUMENTO.map((tipo) => ({ value: tipo, label: tipo }))}
                        />
                      )}
                    </form.Field>
                    <form.Field name="numeroDocumento">
                      {(field) => (
                        <FormTextField
                          field={field}
                          label="Número de documento"
                          required
                          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                        />
                      )}
                    </form.Field>
                  </Stack>
                  <form.Field name="domicilioFiscal">
                    {(field) => <FormTextField field={field} label="Domicilio fiscal" />}
                  </form.Field>
                  <form.Field name="emailFacturacion">
                    {(field) => (
                      <FormTextField field={field} label="Email para recibir la factura" type="email" />
                    )}
                  </form.Field>
                </Stack>
              )
            }
          </form.Subscribe>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onDone}>
          Cancelar
        </Button>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" variant="contained" disabled={isSubmitting || inform.isPending}>
              Informar pago
            </Button>
          )}
        </form.Subscribe>
      </DialogActions>
    </Box>
  );
}

/** Formulario «Informar pago»: multipart con comprobante y, opcionalmente, datos de facturación. */
export const InformarPagoDialog = createCallable<InformarPagoProps, boolean>(
  ({ call, ...props }) => {
    const theme = useTheme();
    const fullScreen = useMediaQuery(theme.breakpoints.down('sm'));
    return (
      <Dialog open={!call.ended} onClose={() => call.end(false)} fullWidth maxWidth="sm" fullScreen={fullScreen}>
        <DialogTitle>Informar pago</DialogTitle>
        <InformarPagoForm {...props} onDone={() => call.end(true)} />
      </Dialog>
    );
  },
  EXIT_ANIMATION_MS,
);
