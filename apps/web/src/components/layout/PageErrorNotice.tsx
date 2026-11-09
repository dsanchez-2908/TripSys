import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { ApiError } from '../../api/http';
import { LinkButton } from '../LinkButton';

type NoticeProps = {
  title: string;
  message: string;
  action: 'home' | 'retry';
  onRetry?: () => void;
};

function Notice({ title, message, action, onRetry }: NoticeProps) {
  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h2" sx={{ fontSize: 18 }}>
          {title}
        </Typography>
        <Typography color="text.secondary">{message}</Typography>
        {action === 'home' ? (
          <LinkButton to="/" variant="contained">
            Ir al inicio
          </LinkButton>
        ) : (
          <Button variant="outlined" onClick={onRetry}>
            Reintentar
          </Button>
        )}
      </Stack>
    </Paper>
  );
}

const TITLES_BY_STATUS: Record<number, string> = {
  403: 'No tenés acceso',
  404: 'No encontrado',
};

/**
 * Error de una pantalla, dentro del shell (error por defecto del router): 403 y 404 ofrecen volver
 * al inicio; el resto, reintentar. Los errores de sesión (sin shell) los atiende `RootErrorPage`.
 */
export function PageErrorNotice({ error, reset }: ErrorComponentProps) {
  const title = error instanceof ApiError ? TITLES_BY_STATUS[error.status] : undefined;
  return (
    <Notice
      title={title ?? 'Algo salió mal'}
      message={error instanceof Error ? error.message : 'Ocurrió un error inesperado.'}
      action={title ? 'home' : 'retry'}
      onRetry={reset}
    />
  );
}

/** Ruta inexistente (404 del router), dentro del shell. */
export function PageNotFoundNotice() {
  return (
    <Notice
      title="Página no encontrada"
      message="La dirección que buscás no existe o ya no está disponible."
      action="home"
    />
  );
}
