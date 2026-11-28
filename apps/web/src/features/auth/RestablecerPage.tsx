import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { PasswordField } from '../../components/form/PasswordField';
import { LinkButton } from '../../components/LinkButton';
import { LinkText } from '../../components/LinkText';
import { resetPasswordSchema } from './auth.schema';
import { AuthShell } from './AuthShell';
import { recoveryTokenQueryOptions, useResetPassword } from './recovery.queries';

function InvalidLink({ message }: { message: string }) {
  return (
    <Stack spacing={2.5}>
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
          No pudimos validar el enlace
        </Typography>
      </Box>
      <Alert severity="error">{message}</Alert>
      <LinkButton to="/olvide" variant="contained" size="large" fullWidth>
        Pedir un enlace nuevo
      </LinkButton>
    </Stack>
  );
}

function ResetForm({ token, username }: { token: string; username: string }) {
  const reset = useResetPassword(token);

  const form = useForm({
    defaultValues: { newPassword: '', confirmPassword: '' },
    validators: { onChange: resetPasswordSchema },
    onSubmit: ({ value }) => reset.mutate(value.newPassword),
  });

  if (reset.isSuccess) {
    return (
      <Stack spacing={2.5}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
            ¡Listo!
          </Typography>
        </Box>
        <Alert severity="success">
          Tu clave se actualizó correctamente. Ya podés ingresar con tu usuario <b>{username}</b> y
          tu clave nueva.
        </Alert>
        <LinkButton to="/login" variant="contained" size="large" fullWidth>
          Ir a ingresar
        </LinkButton>
      </Stack>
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
    >
      <Stack spacing={2.5}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
            Elegí tu clave nueva
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>
            Hola, tu usuario es <b>{username}</b>.
          </Typography>
        </Box>
        <Alert severity="info" icon={false}>
          La clave nueva debe cumplir la política de seguridad vigente. Por defecto: al menos 10
          caracteres, con una mayúscula, un número y un carácter especial.
        </Alert>
        <ApiErrorAlert error={reset.error} />
        <form.Field name="newPassword">
          {(field) => (
            <PasswordField field={field} label="Clave nueva" autoFocus autoComplete="new-password" />
          )}
        </form.Field>
        <form.Field name="confirmPassword">
          {(field) => (
            <PasswordField field={field} label="Repetir clave nueva" autoComplete="new-password" />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isSubmitting || reset.isPending}
            >
              Guardar clave nueva
            </Button>
          )}
        </form.Subscribe>
        <Typography sx={{ textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
          ¿El enlace venció?{' '}
          <LinkText to="/olvide" sx={{ fontWeight: 500 }}>
            Pedí uno nuevo
          </LinkText>
        </Typography>
      </Stack>
    </Box>
  );
}

/** Enlace del mail de recuperación: valida el token y deja elegir la clave definitiva. */
export function RestablecerPage() {
  const { token } = useSearch({ from: '/restablecer' });
  const validation = useQuery({ ...recoveryTokenQueryOptions(token ?? ''), enabled: Boolean(token) });

  let content;
  if (!token) {
    content = <InvalidLink message="El enlace no es válido. Pedí uno nuevo para recuperar tu acceso." />;
  } else if (validation.isError) {
    content = <InvalidLink message={validation.error.message} />;
  } else if (!validation.data) {
    content = (
      <Box sx={{ display: 'grid', placeItems: 'center', py: 6 }}>
        <CircularProgress size={28} aria-label="Validando el enlace" />
      </Box>
    );
  } else {
    content = <ResetForm token={token} username={validation.data.username} />;
  }

  return <AuthShell>{content}</AuthShell>;
}
