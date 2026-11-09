import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import { z } from 'zod';
import type { CatalogDescription, CatalogInput, CatalogItem } from '../../api/catalogs';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormCheckboxField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { isDecimal, parseDecimal } from '../../lib/forms';
import { useCreateCatalogItem, useUpdateCatalogItem } from './catalogs.queries';

export const CATALOG_FIELD_LABELS: Record<string, string> = {
  requiereComprobante: 'Requiere comprobante',
  soloManual: 'Solo registro manual',
  cuentaFalta: 'Cuenta como falta',
  porcentaje: 'Porcentaje (%)',
  monto: 'Monto fijo (ARS)',
};

type Values = Record<string, string | boolean>;

/** Becas: se elige porcentaje o monto fijo (la BD exige exactamente uno de los dos). */
function initialValues(catalog: CatalogDescription, item?: CatalogItem): Values {
  const values: Values = { nombre: item?.nombre ?? '', activo: item?.activo ?? true };
  if (catalog.name === 'becas') {
    const percentage = item?.porcentaje;
    values.tipo = item && percentage === null ? 'MONTO' : 'PORCENTAJE';
    values.valor = item ? String((percentage ?? item.monto) ?? '') : '';
    return values;
  }
  for (const field of catalog.fields) {
    const current = item?.[field.key];
    values[field.key] = field.kind === 'bool' ? Boolean(current) : current === null || current === undefined ? '' : String(current);
  }
  return values;
}

function buildSchema(catalog: CatalogDescription) {
  const shape: Record<string, z.ZodType> = {
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(100, 'Máximo 100 caracteres'),
    activo: z.boolean(),
  };
  if (catalog.name === 'becas') {
    shape.tipo = z.enum(['PORCENTAJE', 'MONTO']);
    shape.valor = z.string().refine((value) => isDecimal(value) && parseDecimal(value) > 0, 'Ingresá un valor mayor a cero');
    return z.object(shape).superRefine((value, ctx) => {
      if (value.tipo === 'PORCENTAJE' && parseDecimal(String(value.valor)) > 100) {
        ctx.addIssue({ code: 'custom', path: ['valor'], message: 'El porcentaje no puede superar 100' });
      }
    });
  }
  for (const field of catalog.fields) {
    shape[field.key] =
      field.kind === 'bool' ? z.boolean() : field.kind === 'number' ? z.string().refine(isDecimal, 'Ingresá un número válido') : z.string().trim().max(200, 'Máximo 200 caracteres');
  }
  return z.object(shape);
}

function toInput(catalog: CatalogDescription, values: Record<string, unknown>): CatalogInput {
  const input: CatalogInput = { nombre: String(values.nombre), activo: Boolean(values.activo) };
  if (catalog.name === 'becas') {
    const amount = parseDecimal(String(values.valor));
    input.porcentaje = values.tipo === 'PORCENTAJE' ? amount : null;
    input.monto = values.tipo === 'MONTO' ? amount : null;
    return input;
  }
  for (const field of catalog.fields) {
    const value = values[field.key];
    input[field.key] = field.kind === 'number' ? parseDecimal(String(value)) : field.kind === 'bool' ? Boolean(value) : String(value);
  }
  return input;
}

type Props = { catalog: CatalogDescription; item?: CatalogItem };

function Body({ catalog, item, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateCatalogItem(catalog.name);
  const update = useUpdateCatalogItem(catalog.name);
  const mutation = item ? update : create;
  const schema = buildSchema(catalog);

  const form = useForm({
    defaultValues: initialValues(catalog, item),
    // El schema se arma en runtime según el catálogo: se valida a mano y se asigna cada error a su campo.
    validators: {
      onChange: ({ value }) => {
        const result = schema.safeParse(value);
        if (result.success) return undefined;
        const fields: Record<string, string> = {};
        for (const issue of result.error.issues) fields[String(issue.path[0])] ??= issue.message;
        return { fields };
      },
    },
    onSubmit: ({ value }) => {
      const input = toInput(catalog, schema.parse(value) as Record<string, unknown>);
      const done = {
        onSuccess: () => {
          notify.success(item ? 'Elemento actualizado.' : 'Elemento agregado.');
          onClose();
        },
      };
      if (item) update.mutate({ id: item.id, input }, done);
      else create.mutate(input, done);
    },
  });

  return (
    <FormModal
      open={open}
      title={`${item ? 'Editar' : 'Nuevo'} · ${catalog.label}`}
      submitLabel={item ? 'Guardar' : 'Agregar'}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <form.Field name="nombre">
        {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
      </form.Field>
      {catalog.name === 'becas' ? (
        <FieldRow>
          <form.Field name="tipo">
            {(field) => (
              <FormSelectField
                field={field}
                label="Tipo de descuento"
                options={[
                  { value: 'PORCENTAJE', label: 'Porcentaje' },
                  { value: 'MONTO', label: 'Monto fijo' },
                ]}
              />
            )}
          </form.Field>
          <form.Field name="valor">
            {(field) => (
              <FormTextField
                field={field}
                label="Valor"
                required
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
            )}
          </form.Field>
        </FieldRow>
      ) : (
        catalog.fields.map((definition) => (
          <form.Field key={definition.key} name={definition.key}>
            {(field) =>
              definition.kind === 'bool' ? (
                <FormCheckboxField field={field} label={CATALOG_FIELD_LABELS[definition.key] ?? definition.key} />
              ) : (
                <FormTextField
                  field={field}
                  label={CATALOG_FIELD_LABELS[definition.key] ?? definition.key}
                  required={definition.kind === 'number'}
                />
              )
            }
          </form.Field>
        ))
      )}
      <form.Field name="activo">
        {(field) => <FormCheckboxField field={field} label="Activo (aparece en los formularios)" />}
      </form.Field>
    </FormModal>
  );
}

/** Alta o edición de un elemento de un catálogo, con los campos propios de cada uno. */
export const CatalogItemDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
