import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

type DetailDrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  width?: number;
  children: ReactNode;
};

/** Panel lateral derecho para ver el detalle de una fila sin salir del listado. */
export function DetailDrawer({ open, onClose, title, subtitle, width = 560, children }: DetailDrawerProps) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: { sx: { width: { xs: '100%', sm: width }, maxWidth: '100%', borderRadius: 0, bgcolor: 'background.default' } },
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          minHeight: 64,
          borderBottom: 1,
          borderColor: 'divider',
          flexShrink: 0,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap variant="h3" sx={{ fontSize: 16, color: 'brand.title' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <IconButton aria-label="Cerrar" onClick={onClose}>
          <X size={18} />
        </IconButton>
      </Stack>
      <Box sx={{ p: 3, overflowY: 'auto', flex: 1 }}>{children}</Box>
    </Drawer>
  );
}
