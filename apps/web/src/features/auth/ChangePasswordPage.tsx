import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { PasswordField } from '../../components/form/PasswordField';
import { Brand } from '../../components/layout/Brand';
import { LinkButton } from '../../components/LinkButton';
import { homePathOf } from '../session/home-path';
import { useChangePassword, useLogout, useMe } from '../session/session.queries';
import { changePasswordSchema } from './auth.schema';

/** Cambio de clave: obligatorio en el primer ingreso (clave provisoria) y voluntario después. */
export function ChangePasswordPage() {
  const me = useMe();
  const navigate = useNavigate();
  const changePassword = useChangePassword();
  const logout = useLogout();
  const forced = me.mustChangePassword;

  const form = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
    validators: { onChange: changePasswordSchema },
    onSubmit: ({ value }) => {
      changePassword.mutate(
        { currentPassword: value.currentPassword, newPassword: value.newPassword },
        {
          onSuccess: () => {
            notify.success('Tu clave se actualizó correctamente.');
            return navigate({ to: homePathOf(me) });
          },
        },
      );
    },
  });

  return (
    <Box
      sx={{
        display: 'grid',
        placeItems: 'center',
        minHeight: '100vh',
        boxSizing: 'border-box',
        p: 2,
      }}
    >
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 420 }}>
        <Brand iconSize={30} fontSize={18} />
        <Paper sx={{ p: 3 }}>
          <Box
            component="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
          >
            <Stack spacing={2.5}>
              <Box>
                <Typography variant="h1" sx={{ fontSize: 22, color: 'brand.title' }}>
                  {forced ? 'Cambiá tu clave provisoria' : 'Cambiar clave'}
                </Typography>
                <Typography sx={{ mt: 1, color: 'text.secondary' }}>
                  {forced
                    ? 'Por seguridad, tenés que elegir una clave propia antes de continuar.'
                    : 'Ingresá tu clave actual y elegí una nueva.'}
                </Typography>
              </Box>
              <Alert severity="info" icon={false}>
                La clave nueva debe cumplir la política de seguridad vigente. Por defecto: al menos 10
                caracteres, con una mayúscula, un número y un carácter especial.
              </Alert>
              <ApiErrorAlert error={changePassword.error} />
              <form.Field name="currentPassword">
                {(field) => (
                  <PasswordField
                    field={field}
                    label="Clave actual"
                    autoFocus
                    autoComplete="current-password"
                  />
                )}
              </form.Field>
              <form.Field name="newPassword">
                {(field) => (
                  <PasswordField field={field} label="Clave nueva" autoComplete="new-password" />
                )}
              </form.Field>
              <form.Field name="confirmPassword">
                {(field) => (
                  <PasswordField
                    field={field}
                    label="Repetir clave nueva"
                    autoComplete="new-password"
                  />
                )}
              </form.Field>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                {forced ? (
                  <Button color="inherit" onClick={() => logout.mutate()}>
                    Cerrar sesión
                  </Button>
                ) : (
                  <LinkButton to={homePathOf(me)} color="inherit">
                    Cancelar
                  </LinkButton>
                )}
                <form.Subscribe selector={(state) => state.isSubmitting}>
                  {(isSubmitting) => (
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={isSubmitting || changePassword.isPending}
                    >
                      Cambiar clave
                    </Button>
                  )}
                </form.Subscribe>
              </Stack>
            </Stack>
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
}
