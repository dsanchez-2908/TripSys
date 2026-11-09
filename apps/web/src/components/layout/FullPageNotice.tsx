import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { useLogout } from '../../features/session/session.queries';
import { Brand } from './Brand';

type Props = {
  title: string;
  message: string;
  /** Acción extra antes de "Cerrar sesión" (p. ej. reintentar). */
  extraAction?: ReactNode;
};

/** Aviso a pantalla completa, sin shell: marca, mensaje y siempre una salida para cerrar sesión. */
export function FullPageNotice({ title, message, extraAction }: Props) {
  const logout = useLogout();

  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', p: 2 }}>
      <Stack spacing={3} sx={{ alignItems: 'center', maxWidth: 420, textAlign: 'center' }}>
        <Brand iconSize={30} fontSize={18} />
        <Typography variant="h1" sx={{ fontSize: 20 }}>
          {title}
        </Typography>
        <Typography color="text.secondary">{message}</Typography>
        <Stack direction="row" spacing={1}>
          {extraAction}
          <Button variant="contained" onClick={() => logout.mutate()}>
            Cerrar sesión
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
