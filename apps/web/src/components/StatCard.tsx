import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

type StatCardProps = {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  caption?: ReactNode;
};

/** KPI de dashboard: ícono en cuadrado tintado, etiqueta en mayúsculas, número grande y leyenda. */
export function StatCard({ label, value, icon: Icon, caption }: StatCardProps) {
  return (
    <Paper sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            display: 'grid',
            placeItems: 'center',
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: '10px',
            bgcolor: 'brand.tint',
            color: 'brand.tintText',
          }}
        >
          <Icon size={18} aria-hidden />
        </Box>
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 500,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: 'text.secondary',
          }}
        >
          {label}
        </Typography>
      </Stack>
      <Typography sx={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>{value}</Typography>
      {caption && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{caption}</Typography>
      )}
    </Paper>
  );
}
