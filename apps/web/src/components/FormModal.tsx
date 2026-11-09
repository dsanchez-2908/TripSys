import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';
import { ApiErrorAlert } from './ApiErrorAlert';
import Dialog from './Dialog';

type FormModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: () => void;
  submitLabel: string;
  pending?: boolean;
  error?: Error | null;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg';
  /** Botón de confirmación rojo (acciones destructivas). */
  destructive?: boolean;
  children: ReactNode;
};

/**
 * Cáscara de los diálogos con formulario: título, campos apilados, error del API y acciones.
 * Se usa dentro de un `createCallable`: `open={!call.ended}`.
 */
export function FormModal({
  open,
  title,
  onClose,
  onSubmit,
  submitLabel,
  pending = false,
  error,
  maxWidth = 'sm',
  destructive = false,
  children,
}: FormModalProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth={maxWidth}>
      <DialogTitle>{title}</DialogTitle>
      <Box
        component="form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onSubmit();
        }}
      >
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {children}
            <ApiErrorAlert error={error} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button color="inherit" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={destructive ? 'error' : 'primary'}
            disabled={pending}
          >
            {submitLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

/** Fila de campos que se reparten el ancho (en una columna bajo `sm`). */
export function FieldRow({ children }: { children: ReactNode }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      {children}
    </Stack>
  );
}
