import Button from '@mui/material/Button';
import type { ErrorComponentProps } from '@tanstack/react-router';
import { ApiError } from '../../api/http';
import { FullPageNotice } from './FullPageNotice';

/** Error de sesión (sin shell): el 403 es un usuario sin acceso; el resto permite reintentar. */
export function RootErrorPage({ error, reset }: ErrorComponentProps) {
  if (error instanceof ApiError && error.status === 403) {
    return <FullPageNotice title="No tenés acceso" message={error.message} />;
  }
  return (
    <FullPageNotice
      title="Algo salió mal"
      message={error instanceof Error ? error.message : 'Ocurrió un error inesperado.'}
      extraAction={
        <Button variant="outlined" onClick={reset}>
          Reintentar
        </Button>
      }
    />
  );
}
