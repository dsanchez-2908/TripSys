import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { UserView } from '../../api/users';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import Dialog from '../../components/Dialog';
import { PasswordField } from '../../components/form/PasswordField';
import { useResetUserPassword } from './users.queries';
import { resetPasswordSchema } from './users.schema';

function ResetPasswordForm({ user, onDone }: { user: UserView; onDone: () => void }) {
  const reset = useResetUserPassword();

  const form = useForm({
    defaultValues: { provisionalPassword: '' },
    validators: { onChange: resetPasswordSchema },
    onSubmit: ({ value }) => {
      reset.mutate(
        { id: user.id, provisionalPassword: value.provisionalPassword },
        {
          onSuccess: () => {
            notify.success(`Se restableció la clave de ${user.username}.`);
            onDone();
          },
        },
      );
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            Ingresá una clave provisoria para {user.nombre} {user.apellido}. Va a tener que cambiarla
            en su próximo ingreso.
          </DialogContentText>
          <form.Field name="provisionalPassword">
            {(field) => (
              <PasswordField
                field={field}
                label="Clave provisoria"
                required
                autoFocus
                autoComplete="new-password"
                helperText="El usuario deberá cambiarla en su primer ingreso"
              />
            )}
          </form.Field>
          <ApiErrorAlert error={reset.error} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={reset.isPending}>
          Restablecer clave
        </Button>
      </DialogActions>
    </form>
  );
}

/** Se abre con `ResetPasswordDialog.call({ user })`; su `<ResetPasswordDialog />` (Root) va en la página. */
export const ResetPasswordDialog = createCallable<{ user: UserView }, void>(({ call, user }) => (
  <Dialog open={!call.ended} onClose={() => call.end()} fullWidth maxWidth="xs">
    <DialogTitle>Restablecer clave</DialogTitle>
    <ResetPasswordForm user={user} onDone={() => call.end()} />
  </Dialog>
), EXIT_ANIMATION_MS);
