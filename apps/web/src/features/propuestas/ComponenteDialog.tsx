import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { Componente } from '../../api/propuestas';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormCheckboxField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull } from '../../lib/forms';
import { useCreateComponente, useUpdateComponente } from './propuestas.queries';
import { componenteSchema } from './propuestas.schema';

type Props = { propuestaId: number; componente?: Componente; nextOrden: number };

function Body({ propuestaId, componente, nextOrden, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateComponente(propuestaId);
  const update = useUpdateComponente();
  const mutation = componente ? update : create;

  const form = useForm({
    defaultValues: {
      nombre: componente?.nombre ?? '',
      descripcion: componente?.descripcion ?? '',
      obligatorio: componente?.obligatorio ?? true,
      orden: String(componente?.orden ?? nextOrden),
      activo: componente?.activo ?? true,
    },
    validators: { onChange: componenteSchema },
    onSubmit: ({ value }) => {
      const parsed = componenteSchema.parse(value);
      const input = {
        nombre: parsed.nombre,
        descripcion: emptyToNull(parsed.descripcion),
        obligatorio: parsed.obligatorio,
        orden: Number(parsed.orden),
        activo: parsed.activo,
      };
      const done = {
        onSuccess: () => {
          notify.success(componente ? 'Componente actualizado.' : 'Componente agregado.');
          onClose();
        },
      };
      if (componente) update.mutate({ id: componente.id, input }, done);
      else create.mutate(input, done);
    },
  });

  return (
    <FormModal
      open={open}
      title={componente ? 'Editar componente' : 'Nuevo componente'}
      submitLabel={componente ? 'Guardar' : 'Agregar componente'}
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <form.Field name="nombre">
        {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
      </form.Field>
      <form.Field name="descripcion">
        {(field) => <FormTextField field={field} label="Descripción" multiline rows={2} />}
      </form.Field>
      <FieldRow>
        <form.Field name="orden">
          {(field) => (
            <FormTextField
              field={field}
              label="Orden"
              required
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          )}
        </form.Field>
      </FieldRow>
      <Typography component="div" sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <form.Field name="obligatorio">
          {(field) => <FormCheckboxField field={field} label="Obligatorio" />}
        </form.Field>
        <form.Field name="activo">
          {(field) => <FormCheckboxField field={field} label="Activo" />}
        </form.Field>
      </Typography>
    </FormModal>
  );
}

/** Alta o edición de un componente de la propuesta. */
export const ComponenteDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
