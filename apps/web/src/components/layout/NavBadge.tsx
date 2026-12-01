import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { pendingSolicitudesBecaQueryOptions } from '../../features/becas/becas.queries';
import { consultasPendientesTotalQueryOptions } from '../../features/consultas/consultas.queries';
import { pendingAccessRequestsQueryOptions } from '../../features/solicitudes-acceso/solicitudes-acceso.queries';
import type { NavBadgeKind } from './navigation';

/** Cantidad de pendientes de cada tipo de badge; `0` si todavía no cargó. */
function usePendingCount(kind: NavBadgeKind): number {
  const access = useQuery({
    ...pendingAccessRequestsQueryOptions,
    enabled: kind === 'solicitudes-acceso',
    staleTime: 60_000,
  });
  const becas = useQuery({
    ...pendingSolicitudesBecaQueryOptions,
    enabled: kind === 'becas',
    staleTime: 60_000,
  });
  const consultas = useQuery({
    ...consultasPendientesTotalQueryOptions,
    enabled: kind === 'consultas',
    staleTime: 60_000,
  });
  if (kind === 'consultas') return consultas.data?.total ?? 0;
  return (kind === 'solicitudes-acceso' ? access.data : becas.data)?.length ?? 0;
}

/** Contador de pendientes a la derecha del texto del ítem (sidebar expandido). */
export function NavBadgeCount({ kind }: { kind: NavBadgeKind }) {
  const count = usePendingCount(kind);
  if (count === 0) return null;
  return (
    <Box
      component="span"
      aria-label={`${count} pendientes`}
      sx={{
        ml: 'auto',
        minWidth: 20,
        height: 20,
        px: 0.75,
        display: 'inline-grid',
        placeItems: 'center',
        borderRadius: 9999,
        fontSize: 11,
        fontWeight: 600,
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
      }}
    >
      {count > 99 ? '99+' : count}
    </Box>
  );
}

/** Punto sobre el ícono cuando el sidebar está colapsado y hay pendientes. */
export function NavBadgeDot({ kind, children }: { kind: NavBadgeKind; children: ReactNode }) {
  const count = usePendingCount(kind);
  return (
    <Badge variant="dot" color="primary" invisible={count === 0} aria-label={count > 0 ? `${count} pendientes` : undefined}>
      {children}
    </Badge>
  );
}
