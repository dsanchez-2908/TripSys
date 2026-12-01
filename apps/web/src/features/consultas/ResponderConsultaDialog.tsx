import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import { z } from 'zod';
import type { Consulta } from '../../api/consultas';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormTextField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { useResponderConsulta } from './consultas.queries';
import { MAX_RESPUESTA } from './consultas.rules';

const schema = z.object({
  respuesta: z
    .string()
    .trim()
    .min(1, 'Escribí la respuesta')
    .max(MAX_RESPUESTA, `Máximo ${MAX_RESPUESTA} caracteres`),
});

type Props = { consulta: Consulta };

function Body({ consulta, open, onClose }: Props & { open: boolean; onClose: (done: boolean) => void }) {
  const responder = useResponderConsulta();
  const editing = consulta.estado === 'RESPONDIDA';

  const form = useForm({
    defaultValues: { respuesta: consulta.respuesta ?? '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) =>
      responder.mutate(
        { id: consulta.id, respuesta: schema.parse(value).respuesta },
        {
          onSuccess: () => {
            notify.success(
              editing
                ? 'Respuesta actualizada.'
                : 'Consulta respondida: el alumno recibe la respuesta por mail.',
            );
            onClose(true);
          },
        },
      ),
  });

  return (
    <FormModal
      open={open}
      title={editing ? 'Editar respuesta' : 'Responder consulta'}
      submitLabel={editing ? 'Guardar respuesta' : 'Responder'}
      maxWidth="sm"
      onClose={() => onClose(false)}
      onSubmit={() => form.handleSubmit()}
      pending={responder.isPending}
      error={responder.error}
    >
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        {consulta.alumno} · {consulta.propuesta} · {consulta.edicion}
      </Typography>
      <Typography sx={{ fontSize: 14, whiteSpace: 'pre-line', borderLeft: 3, borderColor: 'primary.main', pl: 1.5 }}>
        {consulta.pregunta}
      </Typography>
      <form.Field name="respuesta">
        {(field) => (
          <FormTextField
            field={field}
            label="Respuesta"
            required
            multiline
            rows={5}
            autoFocus
            helperText={
              editing
                ? 'Al guardar se corrige la respuesta que ve el alumno.'
                : 'El alumno la recibe por mail y la ve en el portal.'
            }
          />
        )}
      </form.Field>
    </FormModal>
  );
}

/** Responde (o corrige la respuesta de) una consulta; resuelve `true` si se guardó. */
export const ResponderConsultaDialog = createCallable<Props, boolean>(
  ({ call, consulta }) => <Body consulta={consulta} open={!call.ended} onClose={(done) => call.end(done)} />,
  EXIT_ANIMATION_MS,
);
