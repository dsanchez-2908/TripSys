import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useRouter, useSearch } from '@tanstack/react-router';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { LinkText } from '../../components/LinkText';
import { FormTextField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { LogoFull } from '../../components/layout/LogoMark';
import { registerSchema } from '../auth/auth.schema';
import { BrandPanel } from '../auth/LoginPage';
import { safeNextPath } from '../auth/next-path';
import { useRegister } from './registro.queries';

/** Auto-registro público del alumno: crea el usuario, inicia sesión y lleva al portal. */
export function RegistroPage() {
  const router = useRouter();
  const { next } = useSearch({ from: '/registro' });
  const register = useRegister();

  const form = useForm({
    defaultValues: { username: '', password: '', nombre: '', apellido: '', dni: '', email: '' },
    validators: { onChange: registerSchema },
    onSubmit: ({ value }) => {
      register.mutate(registerSchema.parse(value), {
        onSuccess: () => {
          const target = safeNextPath(next);
          return router.history.push(target?.startsWith('/alumno') ? target : '/alumno');
        },
      });
    },
  });

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Stack sx={{ p: { xs: 3, sm: 6 }, bgcolor: 'background.default' }}>
        <Stack sx={{ flex: 1, justifyContent: 'center', alignItems: 'center', py: 4 }}>
          <Box
            component="form"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              form.handleSubmit();
            }}
            sx={{ width: '100%', maxWidth: 440 }}
          >
            <Stack spacing={2.5}>
              <LogoFull width={130} />
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
                  Creá tu usuario de alumno
                </Typography>
                <Typography sx={{ mt: 1, color: 'text.secondary' }}>
                  Con tu usuario vas a poder completar tu legajo, inscribirte a las propuestas e
                  informar tus pagos.
                </Typography>
              </Box>
              <ApiErrorAlert error={register.error} />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <form.Field name="nombre">
                  {(field) => (
                    <FormTextField field={field} label="Nombre" autoComplete="given-name" autoFocus />
                  )}
                </form.Field>
                <form.Field name="apellido">
                  {(field) => (
                    <FormTextField field={field} label="Apellido" autoComplete="family-name" />
                  )}
                </form.Field>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <form.Field name="dni">
                  {(field) => (
                    <FormTextField
                      field={field}
                      label="DNI"
                      placeholder="Sin puntos"
                      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                    />
                  )}
                </form.Field>
                <form.Field name="email">
                  {(field) => (
                    <FormTextField field={field} label="Email" type="email" autoComplete="email" />
                  )}
                </form.Field>
              </Stack>
              <form.Field name="username">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Usuario"
                    autoComplete="username"
                    helperText="Letras, números, punto, guion, guion bajo o @ (3 a 100 caracteres)."
                  />
                )}
              </form.Field>
              <form.Field name="password">
                {(field) => (
                  <PasswordField field={field} label="Contraseña" autoComplete="new-password" />
                )}
              </form.Field>
              <Alert severity="info" icon={false}>
                La contraseña debe cumplir la política de seguridad vigente. Por defecto: al menos
                10 caracteres, con una mayúscula, un número y un carácter especial.
              </Alert>
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={isSubmitting || register.isPending}
                  >
                    Crear usuario
                  </Button>
                )}
              </form.Subscribe>
              <Typography sx={{ textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
                ¿Ya tenés usuario?{' '}
                <LinkText to="/login" search={{ next }} sx={{ fontWeight: 500 }}>
                  Iniciá sesión
                </LinkText>
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </Stack>
      <BrandPanel />
    </Box>
  );
}
