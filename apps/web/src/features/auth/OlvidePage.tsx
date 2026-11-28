import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useSearch } from '@tanstack/react-router';
import type { FormEvent } from 'react';
import { ApiError } from '../../api/http';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { FormTextField } from '../../components/form/FormFields';
import { LinkButton } from '../../components/LinkButton';
import { LinkText } from '../../components/LinkText';
import { accessRequestSchema, recoveryRequestSchema } from './auth.schema';
import { AuthShell } from './AuthShell';
import { useAccessRequest, useRequestRecovery } from './recovery.queries';

const TOO_MANY_ATTEMPTS = 'Hiciste demasiados intentos. Probá de nuevo en unos minutos.';

function submitHandler(onSubmit: () => void) {
  return {
    component: 'form' as const,
    noValidate: true,
    onSubmit: (event: FormEvent) => {
      event.preventDefault();
      event.stopPropagation();
      onSubmit();
    },
  };
}

function errorOf(error: Error | null) {
  if (error instanceof ApiError && error.status === 429) {
    return <Alert severity="error">{TOO_MANY_ATTEMPTS}</Alert>;
  }
  return <ApiErrorAlert error={error} />;
}

function RecoveryRequestForm() {
  const request = useRequestRecovery();

  const form = useForm({
    defaultValues: { identifier: '' },
    validators: { onChange: recoveryRequestSchema },
    onSubmit: ({ value }) => request.mutate(recoveryRequestSchema.parse(value).identifier),
  });

  if (request.isSuccess) {
    return (
      <Stack spacing={2.5}>
        <Alert severity="success">{request.data.message}</Alert>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
          Revisá tu bandeja de entrada y también la carpeta de spam o correo no deseado. El enlace
          dura 60 minutos y se puede usar una sola vez.
        </Typography>
        <LinkButton to="/login" variant="contained" size="large" fullWidth>
          Volver a ingresar
        </LinkButton>
      </Stack>
    );
  }

  return (
    <Box {...submitHandler(() => form.handleSubmit())}>
      <Stack spacing={2.5}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
            ¿Olvidaste tu usuario o tu clave?
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>
            Ingresá tu usuario o tu email y te enviamos un enlace para recuperar el acceso.
          </Typography>
        </Box>
        {errorOf(request.error)}
        <form.Field name="identifier">
          {(field) => (
            <FormTextField
              field={field}
              label="Usuario o email"
              autoFocus
              autoComplete="username"
              placeholder="Tu usuario o tu email"
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isSubmitting || request.isPending}
            >
              Enviarme el enlace
            </Button>
          )}
        </form.Subscribe>
        <Typography sx={{ textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
          ¿No tenés email o no te llega el mensaje?{' '}
          <LinkText to="/olvide" search={{ vista: 'ayuda' }} sx={{ fontWeight: 500 }}>
            Pedí ayuda a Administración
          </LinkText>
        </Typography>
        <Typography sx={{ textAlign: 'center', fontSize: 13 }}>
          <LinkText to="/login" sx={{ fontWeight: 500 }}>
            Volver a ingresar
          </LinkText>
        </Typography>
      </Stack>
    </Box>
  );
}

function AccessRequestForm() {
  const access = useAccessRequest();

  const form = useForm({
    defaultValues: { nombre: '', contacto: '', identificador: '', mensaje: '' },
    validators: { onChange: accessRequestSchema },
    onSubmit: ({ value }) => {
      const input = accessRequestSchema.parse(value);
      access.mutate({
        nombre: input.nombre,
        contacto: input.contacto,
        identificador: input.identificador || undefined,
        mensaje: input.mensaje || undefined,
      });
    },
  });

  if (access.isSuccess) {
    return (
      <Stack spacing={2.5}>
        <Alert severity="success">{access.data.message}</Alert>
        <LinkButton to="/login" variant="contained" size="large" fullWidth>
          Volver a ingresar
        </LinkButton>
      </Stack>
    );
  }

  return (
    <Box {...submitHandler(() => form.handleSubmit())}>
      <Stack spacing={2.5}>
        <Box sx={{ textAlign: 'center' }}>
          <Typography variant="h1" sx={{ fontSize: 26, color: 'brand.title' }}>
            Pedí ayuda a Administración
          </Typography>
          <Typography sx={{ mt: 1, color: 'text.secondary' }}>
            Contanos cómo comunicarnos con vos y Administración te ayuda a recuperar el acceso.
          </Typography>
        </Box>
        {errorOf(access.error)}
        <form.Field name="nombre">
          {(field) => (
            <FormTextField field={field} label="Nombre completo" required autoFocus autoComplete="name" />
          )}
        </form.Field>
        <form.Field name="contacto">
          {(field) => (
            <FormTextField
              field={field}
              label="Email o teléfono de contacto"
              required
              helperText="Por este medio te vamos a responder."
            />
          )}
        </form.Field>
        <form.Field name="identificador">
          {(field) => (
            <FormTextField
              field={field}
              label="Usuario o email que recordás (opcional)"
              helperText="Nos ayuda a encontrar tu cuenta."
            />
          )}
        </form.Field>
        <form.Field name="mensaje">
          {(field) => (
            <FormTextField
              field={field}
              label="Mensaje (opcional)"
              multiline
              rows={3}
              helperText={`${field.state.value.length}/500`}
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={isSubmitting || access.isPending}
            >
              Enviar pedido
            </Button>
          )}
        </form.Subscribe>
        <Typography sx={{ textAlign: 'center', fontSize: 13, color: 'text.secondary' }}>
          ¿Tenés email?{' '}
          <LinkText to="/olvide" sx={{ fontWeight: 500 }}>
            Recuperá el acceso por mail
          </LinkText>
        </Typography>
      </Stack>
    </Box>
  );
}

/** Recuperación de acceso: pedido del enlace por mail o, sin mail, pedido de ayuda a Administración. */
export function OlvidePage() {
  const { vista } = useSearch({ from: '/olvide' });
  return (
    <AuthShell>{vista === 'ayuda' ? <AccessRequestForm /> : <RecoveryRequestForm />}</AuthShell>
  );
}
