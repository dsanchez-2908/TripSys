import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

type SectionCardProps = {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

/** Tarjeta con borde: título, descripción opcional, acciones a la derecha y contenido. */
export function SectionCard({ title, description, actions, children }: SectionCardProps) {
  return (
    <Paper sx={{ p: { xs: 2, sm: 3 } }}>
      {(title || actions) && (
        <Stack
          direction="row"
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: description ? 0.5 : 2 }}
        >
          {title && (
            <Typography variant="h3" sx={{ fontSize: 16 }}>
              {title}
            </Typography>
          )}
          {actions && <Stack direction="row" spacing={1}>{actions}</Stack>}
        </Stack>
      )}
      {description && (
        <Typography sx={{ mb: 2, fontSize: 13, color: 'text.secondary' }}>{description}</Typography>
      )}
      {children}
    </Paper>
  );
}
