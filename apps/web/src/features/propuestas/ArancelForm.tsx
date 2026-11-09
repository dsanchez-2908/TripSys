import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm, useStore } from '@tanstack/react-form';
import { ARANCEL_TIPOS, type Arancel, type ArancelInput } from '../../api/propuestas';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow } from '../../components/FormModal';
import { formatMoney } from '../../lib/format';
import {
  ARANCEL_FIELDS,
  arancelSchema,
  type ArancelFormValues,
  toArancelInput,
} from './propuestas.schema';
import { ARANCEL_TIPO_HELP, ARANCEL_TIPO_LABELS, arancelTotal } from './propuestas.rules';

type ArancelFormProps = {
  arancel: Arancel | null;
  defaultName: string;
  canEdit: boolean;
  pending: boolean;
  error: Error | null;
  submitLabel?: string;
  onSubmit: (input: ArancelInput) => void;
};

const text = (value: number | null | undefined) => (value ? String(value) : '');

/** Formulario de arancel (propuesta o edición): los campos cambian según el tipo elegido. */
export function ArancelForm({
  arancel,
  defaultName,
  canEdit,
  pending,
  error,
  submitLabel = 'Guardar arancel',
  onSubmit,
}: ArancelFormProps) {
  const form = useForm({
    defaultValues: {
      tipo: arancel?.tipo ?? 'CUOTAS',
      nombre: arancel?.nombre ?? defaultName,
      importeMatricula: text(arancel?.importeMatricula),
      importeUnico: text(arancel?.importeUnico),
      cantidadCuotas: text(arancel?.cantidadCuotas),
      importeCuota: text(arancel?.importeCuota),
      diaVencimientoCuota: text(arancel?.diaVencimientoCuota),
    } as ArancelFormValues,
    validators: { onChange: arancelSchema },
    onSubmit: ({ value }) => onSubmit(toArancelInput(arancelSchema.parse(value))),
  });

  const values = useStore(form.store, (state) => state.values);
  const fields = ARANCEL_FIELDS[values.tipo];
  const total = arancelTotal(toArancelInput({ ...values, nombre: values.nombre || '-' }));

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <Stack spacing={2}>
        <FieldRow>
          <form.Field name="tipo">
            {(field) => (
              <FormSelectField
                field={field}
                label="Tipo de arancel"
                required
                disabled={!canEdit}
                options={ARANCEL_TIPOS.map((tipo) => ({ value: tipo, label: ARANCEL_TIPO_LABELS[tipo] }))}
              />
            )}
          </form.Field>
          <form.Field name="nombre">
            {(field) => <FormTextField field={field} label="Nombre del arancel" required disabled={!canEdit} />}
          </form.Field>
        </FieldRow>
        <Alert severity="info" icon={false}>
          {ARANCEL_TIPO_HELP[values.tipo]}
        </Alert>
        {(fields.matricula || fields.unico) && (
          <FieldRow>
            {fields.matricula && (
              <form.Field name="importeMatricula">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Importe de la matrícula (ARS)"
                    disabled={!canEdit}
                    slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                  />
                )}
              </form.Field>
            )}
            {fields.unico && (
              <form.Field name="importeUnico">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Importe del arancel único (ARS)"
                    disabled={!canEdit}
                    slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                  />
                )}
              </form.Field>
            )}
          </FieldRow>
        )}
        {fields.cuotas && (
          <FieldRow>
            <form.Field name="cantidadCuotas">
              {(field) => (
                <FormTextField
                  field={field}
                  label="Cantidad de cuotas"
                  disabled={!canEdit}
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              )}
            </form.Field>
            <form.Field name="importeCuota">
              {(field) => (
                <FormTextField
                  field={field}
                  label="Importe de cada cuota (ARS)"
                  disabled={!canEdit}
                  slotProps={{ htmlInput: { inputMode: 'decimal' } }}
                />
              )}
            </form.Field>
            <form.Field name="diaVencimientoCuota">
              {(field) => (
                <FormTextField
                  field={field}
                  label="Día de vencimiento"
                  disabled={!canEdit}
                  helperText="Del 1 al 28. Vacío: día 10."
                  slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                />
              )}
            </form.Field>
          </FieldRow>
        )}
        {values.tipo !== 'GRATUITA' && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            Total por alumno (sin beca): <strong>{formatMoney(total)}</strong>
          </Typography>
        )}
        <ApiErrorAlert error={error} />
        {canEdit && (
          <Box>
            <Button type="submit" variant="contained" disabled={pending}>
              {submitLabel}
            </Button>
          </Box>
        )}
      </Stack>
    </Box>
  );
}
