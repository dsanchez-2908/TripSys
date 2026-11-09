import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { useForm, useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { createCallable } from 'react-call';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormAutocompleteField } from '../../components/form/FormAutocompleteField';
import {
  FormCheckboxField,
  FormDateField,
  FormSelectField,
  FormTextField,
} from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { formatDate, formatMoney } from '../../lib/format';
import { emptyToNull, parseDecimal, toId } from '../../lib/forms';
import { alumnosQueryOptions } from '../alumnos/alumnos.queries';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { cuotasQueryOptions, inscripcionesQueryOptions } from '../inscripciones/inscripciones.queries';
import { useRegisterManualPago } from './pagos.queries';
import { FACTURA_COMPROBANTES, manualPagoSchema } from './pagos.schema';
import { DOCUMENT_TYPES } from '../../api/pagos';

const todayIso = () => new Date().toISOString().slice(0, 10);

type Props = { alumnoId?: number };

function Body({ alumnoId, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const register = useRegisterManualPago();
  const [file, setFile] = useState<File | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const alumnos = useQuery(alumnosQueryOptions);
  const medios = useCatalogOptions('medios-pago');
  const condiciones = useCatalogOptions('condiciones-fiscales');

  const form = useForm({
    defaultValues: {
      alumnoId: alumnoId ? String(alumnoId) : '',
      inscripcionId: '',
      cuotaId: '',
      medioPagoId: '',
      importe: '',
      fecha: todayIso(),
      solicitaFactura: false,
      tipoComprobante: '',
      razonSocial: '',
      tipoDocumento: 'CUIT' as (typeof DOCUMENT_TYPES)[number],
      numeroDocumento: '',
      condicionFiscalId: '',
      domicilioFiscal: '',
      emailFacturacion: '',
    },
    validators: { onChange: manualPagoSchema },
    onSubmit: ({ value }) => {
      const input = manualPagoSchema.parse(value);
      register.mutate(
        {
          inscripcionId: toId(input.inscripcionId),
          cuotaId: input.cuotaId ? toId(input.cuotaId) : null,
          medioPagoId: toId(input.medioPagoId),
          importe: parseDecimal(input.importe),
          fecha: input.fecha,
          comprobante: file,
          factura: input.solicitaFactura
            ? {
                tipoComprobante: emptyToNull(input.tipoComprobante),
                razonSocial: input.razonSocial,
                tipoDocumento: input.tipoDocumento,
                numeroDocumento: input.numeroDocumento,
                condicionFiscalId: input.condicionFiscalId ? toId(input.condicionFiscalId) : null,
                domicilioFiscal: emptyToNull(input.domicilioFiscal),
                emailFacturacion: emptyToNull(input.emailFacturacion),
              }
            : null,
        },
        {
          onSuccess: (pago) => {
            notify.success(`Pago registrado (${pago.estado === 'APROBADO' ? 'aprobado' : 'pendiente'}).`);
            onClose();
          },
        },
      );
    },
  });

  const selectedAlumno = useStore(form.store, (state) => state.values.alumnoId);
  const selectedInscripcion = useStore(form.store, (state) => state.values.inscripcionId);
  const solicitaFactura = useStore(form.store, (state) => state.values.solicitaFactura);

  const inscripciones = useQuery({
    ...inscripcionesQueryOptions({ alumnoId: selectedAlumno ? toId(selectedAlumno) : undefined }),
    enabled: selectedAlumno !== '',
  });
  const cuotas = useQuery({
    ...cuotasQueryOptions(selectedInscripcion ? toId(selectedInscripcion) : 0),
    enabled: selectedInscripcion !== '',
  });

  const alumnoOptions = (alumnos.data ?? []).map((alumno) => ({
    value: String(alumno.id),
    label: `${alumno.apellido}, ${alumno.nombre} · DNI ${alumno.dni}`,
  }));
  const inscripcionOptions = (inscripciones.data ?? [])
    .filter((item) => item.estado === 'PENDIENTE_PAGO' || item.estado === 'CONFIRMADA')
    .map((item) => ({ value: String(item.id), label: `${item.propuesta} · ${item.edicion}` }));
  const pendingCuotas = (cuotas.data ?? []).filter((cuota) => cuota.estado === 'PENDIENTE');
  const cuotaOptions = [
    { value: '', label: 'Sin cuota específica' },
    ...pendingCuotas.map((cuota) => ({
      value: String(cuota.id),
      label: `${cuota.concepto} · vence ${formatDate(cuota.vencimiento)} · ${formatMoney(cuota.importe)}`,
    })),
  ];

  return (
    <FormModal
      open={open}
      title="Registrar pago manual"
      submitLabel="Registrar pago"
      maxWidth="md"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={register.isPending}
      error={register.error}
    >
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        Para pagos recibidos en persona. Un pago manual queda aprobado y confirma la cuota.
      </Typography>
      <form.Field
        name="alumnoId"
        listeners={{
          onChange: () => {
            form.setFieldValue('inscripcionId', '');
            form.setFieldValue('cuotaId', '');
          },
        }}
      >
        {(field) => (
          <FormAutocompleteField
            field={field}
            label="Alumno"
            required
            options={alumnoOptions}
            loading={alumnos.isLoading}
            placeholder="Buscar por nombre o DNI"
          />
        )}
      </form.Field>
      <FieldRow>
        <form.Field
          name="inscripcionId"
          listeners={{ onChange: () => form.setFieldValue('cuotaId', '') }}
        >
          {(field) => (
            <FormSelectField
              field={field}
              label="Inscripción"
              required
              disabled={selectedAlumno === ''}
              options={inscripcionOptions}
              helperText={
                selectedAlumno !== '' && !inscripciones.isLoading && inscripcionOptions.length === 0
                  ? 'El alumno no tiene inscripciones vigentes.'
                  : undefined
              }
            />
          )}
        </form.Field>
        <form.Field
          name="cuotaId"
          listeners={{
            onChange: ({ value }) => {
              const cuota = pendingCuotas.find((item) => String(item.id) === value);
              if (cuota) form.setFieldValue('importe', String(cuota.importe));
            },
          }}
        >
          {(field) => (
            <FormSelectField
              field={field}
              label="Cuota"
              disabled={selectedInscripcion === ''}
              options={cuotaOptions}
            />
          )}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="medioPagoId">
          {(field) => <FormSelectField field={field} label="Medio de pago" required options={medios.options} />}
        </form.Field>
        <form.Field name="importe">
          {(field) => (
            <FormTextField
              field={field}
              label="Importe (ARS)"
              required
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        </form.Field>
        <form.Field name="fecha">
          {(field) => <FormDateField field={field} label="Fecha del pago" required />}
        </form.Field>
      </FieldRow>

      <Box>
        <Typography component="label" sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}>
          Comprobante (opcional)
        </Typography>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf,image/*"
          hidden
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Button size="small" variant="outlined" onClick={() => fileInput.current?.click()}>
            {file ? 'Cambiar archivo' : 'Elegir archivo'}
          </Button>
          <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
            {file ? file.name : 'PDF o imagen, hasta 25 MB'}
          </Typography>
          {file && (
            <Button size="small" color="inherit" onClick={() => setFile(null)}>
              Quitar
            </Button>
          )}
        </Box>
      </Box>

      <form.Field name="solicitaFactura">
        {(field) => <FormCheckboxField field={field} label="El alumno solicita factura" />}
      </form.Field>
      {solicitaFactura && (
        <>
          <FieldRow>
            <form.Field name="razonSocial">
              {(field) => <FormTextField field={field} label="Razón social / titular" required />}
            </form.Field>
            <form.Field name="tipoComprobante">
              {(field) => (
                <FormSelectField
                  field={field}
                  label="Tipo de comprobante"
                  options={[
                    { value: '', label: 'A definir' },
                    ...FACTURA_COMPROBANTES.map((item) => ({ value: item, label: item })),
                  ]}
                />
              )}
            </form.Field>
          </FieldRow>
          <FieldRow>
            <form.Field name="tipoDocumento">
              {(field) => (
                <FormSelectField
                  field={field}
                  label="Tipo de documento"
                  options={DOCUMENT_TYPES.map((item) => ({ value: item, label: item }))}
                />
              )}
            </form.Field>
            <form.Field name="numeroDocumento">
              {(field) => <FormTextField field={field} label="Número de documento" required />}
            </form.Field>
            <form.Field name="condicionFiscalId">
              {(field) => (
                <FormSelectField
                  field={field}
                  label="Condición fiscal"
                  options={[{ value: '', label: 'Sin dato' }, ...condiciones.options]}
                />
              )}
            </form.Field>
          </FieldRow>
          <FieldRow>
            <form.Field name="domicilioFiscal">
              {(field) => <FormTextField field={field} label="Domicilio fiscal" />}
            </form.Field>
            <form.Field name="emailFacturacion">
              {(field) => <FormTextField field={field} label="Email de facturación" type="email" />}
            </form.Field>
          </FieldRow>
        </>
      )}
    </FormModal>
  );
}

/** Registro de un pago recibido en persona (Administración y Contaduría). */
export const ManualPagoDialog = createCallable<Props, void>(({ call, alumnoId }) => (
  <Body alumnoId={alumnoId} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
