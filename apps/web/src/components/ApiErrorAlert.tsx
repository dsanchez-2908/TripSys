import Alert, { type AlertProps } from '@mui/material/Alert';
import Box from '@mui/material/Box';
import { ApiError } from '../api/http';

type ApiErrorAlertProps = {
  error: Error | null | undefined;
  severity?: AlertProps['severity'];
};

/** Muestra el error de una llamada al API; si trae varios mensajes (p. ej. política de clave), uno por línea. */
export function ApiErrorAlert({ error, severity = 'error' }: ApiErrorAlertProps) {
  if (!error) return null;
  const messages = error instanceof ApiError ? error.messages : [error.message];

  return (
    <Alert severity={severity}>
      {messages.length > 1 ? (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {messages.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </Box>
      ) : (
        messages[0]
      )}
    </Alert>
  );
}
