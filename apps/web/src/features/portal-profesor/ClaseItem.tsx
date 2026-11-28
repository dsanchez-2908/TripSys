import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ClipboardCheck, Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import type { ClaseContext } from '../../api/portal-profesor';
import { LinkButton } from '../../components/LinkButton';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours, formatWeekdayDate, todayIso } from '../../lib/schedule';
import { asistenciaCargada } from './asistencia.rules';
import { ClaseVirtualAcciones } from './ClaseVirtualAcciones';

type ClaseItemProps = {
  clase: ClaseContext;
  /** Muestra edición y propuesta (listados que mezclan ediciones). */
  showEdicion?: boolean;
};

/**
 * Fila de una clase con su acceso a «Tomar asistencia» (o «Ver asistencia», solo lectura, si ya
 * está cargada) y, si es virtual, a la sala. Mismo componente en listados y dashboard.
 */
export function ClaseItem({ clase, showEdicion = true }: ClaseItemProps) {
  const today = todayIso();
  const isToday = clase.fecha === today;
  const isPast = clase.fecha < today;
  const cargada = asistenciaCargada(clase);

  return (
    <Stack
      direction={{ xs: 'column', md: 'row' }}
      spacing={{ xs: 1, md: 2 }}
      sx={{ px: { xs: 2, sm: 2.5 }, py: 1.5, alignItems: { md: 'center' }, justifyContent: 'space-between' }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
            {isToday ? 'Hoy' : formatWeekdayDate(clase.fecha)} · {formatHours(clase.horaInicio, clase.horaFin)}
          </Typography>
          {isToday && <StateChip tone="success" label="Hoy" pulse />}
          {clase.esVirtual && <StateChip tone="info" label="Virtual" />}
          {cargada && <StateChip tone="neutral" label="Asistencia cargada" />}
          {!clase.requiereAsistencia && <StateChip tone="neutral" label="Sin asistencia" />}
        </Stack>
        {showEdicion && (
          <Typography sx={{ fontSize: 13 }}>
            {clase.propuesta} · {clase.edicion}
          </Typography>
        )}
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          Clase {clase.numero}
          {clase.tema ? ` · ${clase.tema}` : ''}
          {clase.componente ? ` · ${clase.componente}` : ''}
          {!isToday && ` · ${formatDate(clase.fecha)}`}
        </Typography>
      </Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ flexShrink: 0, alignItems: { sm: 'center' } }}
      >
        {!cargada && <ClaseVirtualAcciones clase={clase} />}
        {clase.requiereAsistencia &&
          (cargada ? (
            <LinkButton
              to="/profesor/clases/$id/asistencia"
              params={{ id: clase.claseId }}
              variant="outlined"
              color="inherit"
              startIcon={<Eye size={16} />}
            >
              Ver asistencia
            </LinkButton>
          ) : (
            <LinkButton
              to="/profesor/clases/$id/asistencia"
              params={{ id: clase.claseId }}
              variant={isToday || isPast ? 'contained' : 'outlined'}
              startIcon={<ClipboardCheck size={16} />}
            >
              Tomar asistencia
            </LinkButton>
          ))}
      </Stack>
    </Stack>
  );
}

export function ClaseList({ children }: { children: ReactNode }) {
  return <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>{children}</Stack>;
}
