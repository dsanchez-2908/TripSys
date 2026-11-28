import DialogContentText from '@mui/material/DialogContentText';
import { useMutation } from '@tanstack/react-query';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import { z } from 'zod';
import { EXIT_ANIMATION_MS } from './ConfirmDialog';
import { notify } from './AppSnackbar';
import { FormModal } from './FormModal';
import { PasswordField } from './form/PasswordField';

const schema = z.object({ provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria') });

type Props = {
  /** Persona a la que se le restablece la clave (se muestra en el texto). */
  subject: string;
  reset: (provisionalPassword: string) => Promise<unknown>;
};

function Body({ subject, reset, onClose, open }: Props & { onClose: () => void; open: boolean }) {
  const mutation = useMutation({ mutationFn: reset });
  const form = useForm({
    defaultValues: { provisionalPassword: '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) =>
      mutation.mutate(value.provisionalPassword, {
        onSuccess: () => {
          notify.success(`Se restableció la clave de ${subject}.`);
          onClose();
        },
      }),
  });

  return (
    <FormModal
      open={open}
      title="Restablecer clave"
      submitLabel="Restablecer clave"
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <DialogContentText>
        Ingresá una clave provisoria para {subject}. Se la enviamos por mail y tiene un plazo
        limitado (24 h por defecto) para ingresar y elegir su clave definitiva. Si estaba bloqueado
        por no haberla cambiado a tiempo, se reactiva.
      </DialogContentText>
      <form.Field name="provisionalPassword">
        {(field) => (
          <PasswordField
            field={field}
            label="Clave provisoria"
            required
            autoFocus
            autoComplete="new-password"
            helperText="Tendrá que cambiarla en su próximo ingreso"
          />
        )}
      </form.Field>
    </FormModal>
  );
}

/** Restablece la clave de una persona (profesor, alumno…): `ProvisionalPasswordDialog.call({ subject, reset })`. */
export const ProvisionalPasswordDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
