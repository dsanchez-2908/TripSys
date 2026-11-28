import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useNavigate, useRouter, useSearch } from '@tanstack/react-router';
import { ApiError } from '../../api/http';
import { LinkText } from '../../components/LinkText';
import { PasswordField } from '../../components/form/PasswordField';
import { FormTextField } from '../../components/form/FormFields';
import { SCHOOL_NAME, SCHOOL_SUBTITLE } from '../../brand';
import { LogoFull } from '../../components/layout/LogoMark';
import { homePathOf } from '../session/home-path';
import { useLogin } from '../session/session.queries';
import { loginSchema } from './auth.schema';
import { safeNextPath } from './next-path';

const TAGLINE = `Gestión académica de ${SCHOOL_NAME}, en un solo lugar.`;

/** Panel de marca: degradé azul animado (se detiene con prefers-reduced-motion). */
export function BrandPanel() {
  return (
    <Box
      sx={{
        display: { xs: 'none', md: 'flex' },
        position: 'relative',
        overflow: 'hidden',
        flexDirection: 'column',
        justifyContent: 'flex-end',
        gap: 1.5,
        p: 6,
        color: '#FFFFFF',
        backgroundImage:
          'linear-gradient(135deg, #0A3F7A 0%, #0061B2 25%, #1E88E5 50%, #0061B2 75%, #0A3F7A 100%)',
        backgroundSize: '300% 300%',
        '@keyframes brand-gradient': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        '@media (prefers-reduced-motion: no-preference)': {
          animation: 'brand-gradient 18s ease-in-out infinite',
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          top: -120,
          right: -120,
          width: 360,
          height: 360,
          borderRadius: '50%',
          bgcolor: '#4DA3E8',
          opacity: 0.3,
          filter: 'blur(60px)',
        }}
      />
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          bottom: -140,
          left: -100,
          width: 320,
          height: 320,
          borderRadius: '50%',
          bgcolor: '#90CAF9',
          opacity: 0.2,
          filter: 'blur(60px)',
        }}
      />
      <Typography
        component="p"
        sx={{ position: 'relative', fontSize: 13, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.85 }}
      >
        {SCHOOL_SUBTITLE}
      </Typography>
      <Typography
        component="p"
        sx={{ position: 'relative', maxWidth: 420, fontSize: 32, fontWeight: 600, lineHeight: 1.2 }}
      >
        {TAGLINE}
      </Typography>
    </Box>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { next } = useSearch({ from: '/login' });
  const login = useLogin();

  const form = useForm({
    defaultValues: { username: '', password: '' },
    validators: { onChange: loginSchema },
    onSubmit: ({ value }) => {
      login.mutate(loginSchema.parse(value), {
        onSuccess: (me) => {
          if (me.mustChangePassword) return navigate({ to: '/cambiar-clave' });
          const target = safeNextPath(next);
          return target ? router.history.push(target) : navigate({ to: homePathOf(me) });
        },
      });
    },
  });

  const error = login.error;
  const expiredProvisional = error instanceof ApiError && error.code === 'CLAVE_PROVISORIA_VENCIDA';
  const errorMessage =
    error instanceof ApiError && error.status === 429
      ? 'El usuario está bloqueado temporalmente por intentos fallidos. Probá de nuevo en unos minutos.'
      : error?.message;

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
            sx={{ width: '100%', maxWidth: 360 }}
          >
            <Stack spacing={2.5}>
              <LogoFull width={170} />
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
                  Iniciá sesión en tu cuenta
                </Typography>
                <Typography sx={{ mt: 1, color: 'text.secondary' }}>
                  Ingresá tu usuario y contraseña para acceder al sistema.
                </Typography>
              </Box>
              {errorMessage && (
                <Alert severity={expiredProvisional ? 'warning' : 'error'}>
                  {expiredProvisional && <AlertTitle>Tu clave provisoria venció</AlertTitle>}
                  {errorMessage}
                  {expiredProvisional && (
                    <>
                      {' '}
                      <LinkText to="/olvide" search={{ vista: 'ayuda' }} sx={{ fontWeight: 500 }}>
                        Pedir ayuda a Administración
                      </LinkText>
                    </>
                  )}
                </Alert>
              )}
              <form.Field name="username">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Usuario"
                    autoFocus
                    autoComplete="username"
                    placeholder="Tu usuario"
                  />
                )}
              </form.Field>
              <form.Field name="password">
                {(field) => (
                  <PasswordField
                    field={field}
                    label="Contraseña"
                    autoComplete="current-password"
                    placeholder="Tu contraseña"
                  />
                )}
              </form.Field>
              <Typography sx={{ textAlign: 'right', fontSize: 13 }}>
                <LinkText to="/olvide" sx={{ fontWeight: 500 }}>
                  ¿Olvidaste tu usuario o tu clave?
                </LinkText>
              </Typography>
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={isSubmitting || login.isPending}
                  >
                    Ingresar
                  </Button>
                )}
              </form.Subscribe>
              <Typography sx={{ textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
                ¿Sos alumno y todavía no tenés usuario?{' '}
                <LinkText to="/registro" search={{ next }} sx={{ fontWeight: 500 }}>
                  Registrate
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
