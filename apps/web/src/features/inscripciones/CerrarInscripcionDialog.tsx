import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import { z } from 'zod';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { emptyToNull } from '../../lib/forms';
import { useCloseInscripcion } from './inscripciones.queries';

const schema = z.object({
  estado: z.enum(['FINALIZADA', 'INCOMPLETA'], 'Elegí el resultado'),
  motivo: z.string().trim().max(300, 'Máximo 300 caracteres'),
});

type Props = { inscripcionId: number; alumno: string };

function Body({ inscripcionId, alumno, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const close = useCloseInscripcion();
  const form = useForm({
    defaultValues: { estado: '' as 'FINALIZADA' | 'INCOMPLETA' | '', motivo: '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) => {
      const input = schema.parse(value);
      close.mutate(
        { id: inscripcionId, estado: input.estado, motivo: emptyToNull(input.motivo) },
        {
          onSuccess: () => {
            notify.success('Inscripción cerrada.');
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Cerrar inscripción"
      submitLabel="Cerrar inscripción"
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={close.isPending}
      error={close.error}
    >
      <p style={{ margin: 0, fontSize: 14 }}>
        Indicá cómo terminó la cursada de <strong>{alumno}</strong>. Se libera su lugar en la edición.
      </p>
      <form.Field name="estado">
        {(field) => (
          <FormSelectField
            field={field}
            label="Resultado"
            required
            options={[
              { value: 'FINALIZADA', label: 'Finalizada (completó la cursada)' },
              { value: 'INCOMPLETA', label: 'Incompleta (no completó la cursada)' },
            ]}
          />
        )}
      </form.Field>
      <form.Field name="motivo">
        {(field) => <FormTextField field={field} label="Observación (opcional)" multiline rows={2} />}
      </form.Field>
    </FormModal>
  );
}

/** Cierra una inscripción confirmada como Finalizada o Incompleta. */
export const CerrarInscripcionDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
