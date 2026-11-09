import { Moon, Sun } from 'lucide-react';
import { useColorScheme } from '@mui/material/styles';
import { SidebarIconButton } from './SidebarIconButton';

/** Alterna claro/oscuro. Sin elección previa se sigue al sistema; al tocar queda fijado y persistido. */
export function ThemeModeToggle() {
  const { mode, systemMode, setMode } = useColorScheme();
  if (!mode) return null;

  const resolved = mode === 'system' ? systemMode : mode;
  const isDark = resolved === 'dark';

  return (
    <SidebarIconButton
      label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      onClick={() => setMode(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun size={14} /> : <Moon size={14} />}
    </SidebarIconButton>
  );
}
