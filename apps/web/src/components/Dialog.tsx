import type { DialogProps } from '@mui/material/Dialog';
import MuiDialog from '@mui/material/Dialog';

/**
 * `Dialog` de MUI que no se cierra al hacer clic fuera: solo con Cancelar o Escape.
 * Usar este en lugar del de `@mui/material/Dialog`.
 */
export default function Dialog({ onClose, ...props }: DialogProps) {
  return (
    <MuiDialog
      {...props}
      onClose={(event, reason) => {
        if (reason !== 'backdropClick') onClose?.(event, reason);
      }}
    />
  );
}
