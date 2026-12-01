import Box from '@mui/material/Box';
import Button, { type ButtonProps } from '@mui/material/Button';
import LinearProgress from '@mui/material/LinearProgress';
import MuiLink from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRouter } from '@tanstack/react-router';
import { Children, type MouseEvent, type ReactNode } from 'react';
import { EmptyState, Section } from '../../components/Section';
import { SIN_LIMITE } from '../../lib/cupo';
import { formatLongToday, greetingFor } from '../../lib/format';

/** Navegación por ruta como texto: las pantallas del back-office las construye otro módulo. */
function useGo() {
  const router = useRouter();
  return (to: string) => (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    router.history.push(to);
  };
}

export function DashLink({ to, children }: { to: string; children: ReactNode }) {
  const go = useGo();
  return (
    <MuiLink href={to} onClick={go(to)} sx={{ fontSize: 13, fontWeight: 500 }}>
      {children}
    </MuiLink>
  );
}

export function DashButton({ to, ...props }: Omit<ButtonProps, 'href' | 'onClick'> & { to: string }) {
  const go = useGo();
  return <Button size="small" {...props} href={to} onClick={go(to)} />;
}

/** Tarjeta de bienvenida: saludo según la hora, nombre y fecha de hoy. */
export function DashboardGreeting({ nombre, children }: { nombre: string; children?: ReactNode }) {
  const today = formatLongToday();
  return (
    <Paper
      sx={{
        p: { xs: 2.5, sm: 3 },
        bgcolor: 'brand.tint',
        borderColor: 'transparent',
        display: 'flex',
        alignItems: { sm: 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 1.5,
      }}
    >
      <Box>
        <Typography variant="h2" sx={{ fontSize: { xs: 20, sm: 24 }, color: 'brand.title' }}>
          {greetingFor()}, {nombre}
        </Typography>
        <Typography sx={{ mt: 0.5, color: 'text.secondary' }}>
          {today.charAt(0).toUpperCase() + today.slice(1)}
        </Typography>
      </Box>
      {children}
    </Paper>
  );
}

/** Contenedor de página de cada dashboard: bloques apilados con el mismo espaciado. */
export function DashboardPage({ children }: { children: ReactNode }) {
  return (
    <Stack spacing={2} sx={{ maxWidth: 1280, width: '100%' }}>
      {children}
    </Stack>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  const count = Children.count(children);
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          lg: `repeat(${Math.min(count, 4)}, 1fr)`,
        },
      }}
    >
      {children}
    </Box>
  );
}

/** Dos columnas en pantallas anchas, una en el celular. */
export function TwoColumns({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        alignItems: 'start',
        gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
      }}
    >
      {children}
    </Box>
  );
}

type ListRowProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Contenido a la derecha (chip, importe, botón). */
  end?: ReactNode;
};

export function ListRow({ title, subtitle, end }: ListRowProps) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ px: { xs: 2, sm: 2.5 }, py: 1.25, alignItems: 'center', justifyContent: 'space-between' }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 500 }} noWrap>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }} noWrap>
            {subtitle}
          </Typography>
        )}
      </Box>
      {end && <Box sx={{ flexShrink: 0, textAlign: 'right' }}>{end}</Box>}
    </Stack>
  );
}

type ListSectionProps = {
  title: string;
  empty: string;
  isEmpty: boolean;
  /** Enlace «Ver todos» a la pantalla completa. */
  seeAll?: { to: string; label?: string };
  children: ReactNode;
};

/** Lista corta del dashboard con estado vacío y enlace a la pantalla completa. */
export function ListSection({ title, empty, isEmpty, seeAll, children }: ListSectionProps) {
  return (
    <Section
      title={title}
      flush
      action={seeAll && <DashLink to={seeAll.to}>{seeAll.label ?? 'Ver todos'}</DashLink>}
    >
      {isEmpty ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>{children}</Stack>
      )}
    </Section>
  );
}

/** Barra de ocupación de cupo (ocupados sobre cupo máximo); sin cupo (`null`) no hay barra. */
export function OccupancyBar({ ocupados, cupo }: { ocupados: number; cupo: number | null }) {
  if (cupo === null) {
    return (
      <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'right' }}>
        {ocupados} ocupados · {SIN_LIMITE}
      </Typography>
    );
  }
  const value = cupo === 0 ? 0 : Math.min(100, Math.round((ocupados / cupo) * 100));
  return (
    <Box sx={{ minWidth: 120 }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'right' }}>
        {ocupados} de {cupo}
      </Typography>
      <LinearProgress
        variant="determinate"
        value={value}
        aria-label={`Ocupación ${value}%`}
        sx={{ height: 6, borderRadius: 3 }}
      />
    </Box>
  );
}
