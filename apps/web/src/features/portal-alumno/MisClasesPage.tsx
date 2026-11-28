import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { ClaseAlumno } from '../../api/portal-alumno';
import { EmptyState } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours, formatWeekdayDate, todayIso } from '../../lib/schedule';
import { misClasesQueryOptions } from './alumno.queries';
import { UnirmeButton } from './UnirmeButton';

function ClaseRow({ clase }: { clase: ClaseAlumno }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={{ xs: 1, sm: 2 }}
      sx={{ px: { xs: 2, sm: 2.5 }, py: 1.5, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
            {formatHours(clase.horaInicio, clase.horaFin)}
          </Typography>
          {clase.esVirtual && <StateChip tone="info" label="Virtual" />}
        </Stack>
        <Typography sx={{ fontSize: 13 }}>
          {clase.propuesta} · {clase.edicion}
        </Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          Clase {clase.numero}
          {clase.tema ? ` · ${clase.tema}` : ''}
          {clase.componente ? ` · ${clase.componente}` : ''}
          {clase.lugar ? ` · ${clase.lugar}` : ''}
        </Typography>
      </Box>
      <UnirmeButton clase={clase} copy />
    </Stack>
  );
}

/** Próximas clases de las cursadas habilitadas, agrupadas por fecha, con el acceso a las virtuales. */
export function MisClasesPage() {
  const { data: clases } = useSuspenseQuery(misClasesQueryOptions);
  const today = todayIso();

  if (clases.length === 0) {
    return (
      <Paper>
        <EmptyState>No tenés clases próximas en tus cursadas habilitadas.</EmptyState>
      </Paper>
    );
  }

  const porFecha = new Map<string, ClaseAlumno[]>();
  [...clases]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.horaInicio.localeCompare(b.horaInicio))
    .forEach((clase) => porFecha.set(clase.fecha, [...(porFecha.get(clase.fecha) ?? []), clase]));

  return (
    <Stack spacing={2} sx={{ maxWidth: 900, width: '100%' }}>
      {[...porFecha.entries()].map(([fecha, delDia]) => {
        const isToday = fecha === today;
        return (
          <Paper
            key={fecha}
            sx={{ overflow: 'hidden', ...(isToday && { borderColor: 'primary.main' }) }}
          >
            <Stack
              direction="row"
              spacing={1}
              sx={{
                px: { xs: 2, sm: 2.5 },
                py: 1.25,
                alignItems: 'center',
                borderBottom: 1,
                borderColor: 'divider',
                bgcolor: isToday ? 'brand.tint' : undefined,
              }}
            >
              <Typography variant="h3" sx={{ fontSize: 15 }}>
                {isToday ? 'Hoy · ' : ''}
                {formatWeekdayDate(fecha)}
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{formatDate(fecha)}</Typography>
              {isToday && <StateChip tone="success" label="Hoy" pulse />}
            </Stack>
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
              {delDia.map((clase) => (
                <ClaseRow key={clase.id} clase={clase} />
              ))}
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}
