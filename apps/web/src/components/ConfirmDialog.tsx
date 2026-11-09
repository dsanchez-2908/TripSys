import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { createCallable } from 'react-call';
import Dialog from './Dialog';

/** Debe coincidir con la duración de la transición de salida de MUI. */
export const EXIT_ANIMATION_MS = 200;

type ConfirmDialogProps = {
  title: string;
  message: string;
  confirmLabel?: string;
  /** Botón rojo para acciones destructivas o que cortan un acceso. */
  destructive?: boolean;
};

/**
 * Se abre con `ConfirmDialog.call({ title, message })` y resuelve `true` si el usuario confirma.
 * Su `<ConfirmDialog />` (Root) se monta una sola vez en `AppLayout`.
 */
export const ConfirmDialog = createCallable<ConfirmDialogProps, boolean>(
  ({ call, title, message, confirmLabel = 'Confirmar', destructive = false }) => (
    <Dialog open={!call.ended} onClose={() => call.end(false)} fullWidth maxWidth="xs">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={() => call.end(false)}>
          Cancelar
        </Button>
        <Button
          color={destructive ? 'error' : 'primary'}
          variant="contained"
          onClick={() => call.end(true)}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  ),
  EXIT_ANIMATION_MS,
);
