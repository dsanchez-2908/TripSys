import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import { create } from 'zustand';

type Severity = 'success' | 'error' | 'info' | 'warning';

type Notification = { id: number; message: string; severity: Severity };

type NotificationState = {
  current: Notification | null;
  open: boolean;
  show: (message: string, severity: Severity) => void;
  close: () => void;
};

let nextId = 1;

export const useNotificationStore = create<NotificationState>((set) => ({
  current: null,
  open: false,
  show: (message, severity) => set({ current: { id: nextId++, message, severity }, open: true }),
  close: () => set({ open: false }),
}));

/** Avisos globales: `notify.success('Guardado')`. Requiere `<AppSnackbar />` montado (AppLayout). */
export const notify = {
  success: (message: string) => useNotificationStore.getState().show(message, 'success'),
  error: (message: string) => useNotificationStore.getState().show(message, 'error'),
  info: (message: string) => useNotificationStore.getState().show(message, 'info'),
  warning: (message: string) => useNotificationStore.getState().show(message, 'warning'),
};

export function AppSnackbar() {
  const current = useNotificationStore((state) => state.current);
  const open = useNotificationStore((state) => state.open);
  const close = useNotificationStore((state) => state.close);

  return (
    <Snackbar
      key={current?.id}
      open={open}
      autoHideDuration={current?.severity === 'error' ? 8000 : 4000}
      onClose={(_event, reason) => {
        if (reason !== 'clickaway') close();
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
    >
      <Alert
        severity={current?.severity ?? 'info'}
        onClose={close}
        sx={{ alignItems: 'center', whiteSpace: 'pre-line', minWidth: 280 }}
      >
        {current?.message}
      </Alert>
    </Snackbar>
  );
}
