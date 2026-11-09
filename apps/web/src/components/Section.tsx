import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

type SectionProps = {
  title?: string;
  description?: ReactNode;
  /** Botones o enlaces a la derecha del título. */
  action?: ReactNode;
  children: ReactNode;
  /** Sin padding interno (tablas o listas que llegan al borde). */
  flush?: boolean;
};

/** Tarjeta de contenido con título opcional, usada por los portales y los dashboards. */
export function Section({ title, description, action, children, flush = false }: SectionProps) {
  return (
    <Paper sx={{ overflow: 'hidden' }}>
      {(title || action) && (
        <Stack
          direction="row"
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            px: { xs: 2, sm: 2.5 },
            pt: 2,
            pb: description ? 0.5 : 1.5,
          }}
        >
          {title && (
            <Typography variant="h3" sx={{ fontSize: 15 }}>
              {title}
            </Typography>
          )}
          {action}
        </Stack>
      )}
      {description && (
        <Typography sx={{ px: { xs: 2, sm: 2.5 }, pb: 1.5, fontSize: 13, color: 'text.secondary' }}>
          {description}
        </Typography>
      )}
      <Box sx={flush ? undefined : { px: { xs: 2, sm: 2.5 }, pb: 2.5, pt: title ? 0.5 : 2.5 }}>
        {children}
      </Box>
    </Paper>
  );
}

/** Estado vacío de una sección: texto centrado y discreto. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <Typography component="div" sx={{ py: 3, textAlign: 'center', color: 'text.secondary', fontSize: 13 }}>
      {children}
    </Typography>
  );
}
