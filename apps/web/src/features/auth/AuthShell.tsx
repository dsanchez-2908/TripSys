import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';
import { LogoFull } from '../../components/layout/LogoMark';
import { BrandPanel } from './LoginPage';

type AuthShellProps = {
  children: ReactNode;
  /** Ancho máximo de la columna del formulario. */
  maxWidth?: number;
  logoWidth?: number;
};

/** Cáscara de las pantallas públicas: columna del formulario con el logo + panel de marca. */
export function AuthShell({ children, maxWidth = 380, logoWidth = 150 }: AuthShellProps) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
      <Stack sx={{ p: { xs: 3, sm: 6 }, bgcolor: 'background.default' }}>
        <Stack sx={{ flex: 1, justifyContent: 'center', alignItems: 'center', py: 4 }}>
          <Stack spacing={2.5} sx={{ width: '100%', maxWidth }}>
            <LogoFull width={logoWidth} />
            {children}
          </Stack>
        </Stack>
      </Stack>
      <BrandPanel />
    </Box>
  );
}
