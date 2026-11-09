import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useNavigate } from '@tanstack/react-router';
import { KeyRound, LogOut } from 'lucide-react';
import { ConfirmDialog } from '../ConfirmDialog';
import { UserAvatar } from '../UserAvatar';
import { useLogout, useMe } from '../../features/session/session.queries';
import { ROLE_LABELS } from '../../features/session/role-labels';
import { SidebarIconButton } from './SidebarIconButton';
import { ThemeModeToggle } from './ThemeModeToggle';

/** Usuario actual, cambio de tema y cierre de sesión. */
export function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const confirmLogout = async () => {
    const confirmed = await ConfirmDialog.call({
      title: '¿Cerrar sesión?',
      message: 'Vas a volver a la pantalla de inicio de sesión.',
      confirmLabel: 'Cerrar sesión',
    });
    if (confirmed) logout.mutate();
  };

  return (
    <Stack
      spacing={1}
      sx={{
        alignItems: collapsed ? 'center' : 'stretch',
        px: collapsed ? 1 : 1.5,
        py: 1.5,
        flexShrink: 0,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
        <UserAvatar nombre={me.nombre} apellido={me.apellido} />
        {!collapsed && (
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>
              {me.nombre} {me.apellido}
            </Typography>
            <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.3 }}>
              {ROLE_LABELS[me.role]}
            </Typography>
          </Box>
        )}
      </Stack>
      <Stack direction={collapsed ? 'column' : 'row'} spacing={0.5} sx={{ alignItems: 'center' }}>
        <ThemeModeToggle />
        <SidebarIconButton label="Cambiar clave" onClick={() => navigate({ to: '/cambiar-clave' })}>
          <KeyRound size={14} />
        </SidebarIconButton>
        <SidebarIconButton label="Cerrar sesión" onClick={confirmLogout}>
          <LogOut size={14} />
        </SidebarIconButton>
      </Stack>
    </Stack>
  );
}
