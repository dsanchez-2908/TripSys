import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import { Menu } from 'lucide-react';
import { Brand } from './Brand';
import { MOBILE_TOP_BAR_HEIGHT } from './dimensions';

/** Barra superior fija que reemplaza al sidebar bajo `md`. */
export function MobileTopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <Stack
      component="header"
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        display: { xs: 'flex', md: 'none' },
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: MOBILE_TOP_BAR_HEIGHT,
        zIndex: 'appBar',
        px: 2,
        bgcolor: 'background.default',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <IconButton aria-label="Abrir menú" edge="start" onClick={onOpenMenu}>
        <Menu size={20} />
      </IconButton>
      <Brand iconSize={22} fontSize={15} />
    </Stack>
  );
}
