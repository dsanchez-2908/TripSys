import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarClock, CalendarDays, Laptop, Presentation } from 'lucide-react';
import { LinkButton } from '../../components/LinkButton';
import { EmptyState } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { Fact } from '../portal-alumno/PropuestasPage';
import { edicionBadge } from './edicion-estado';
import { misEdicionesQueryOptions } from './profesor.queries';

/** Ediciones donde el profesor dicta alguna clase, en tarjetas (se ven bien en el celular). */
export function MisEdicionesPage() {
  const { data: ediciones } = useSuspenseQuery(misEdicionesQueryOptions);

  if (ediciones.length === 0) {
    return (
      <Paper>
        <EmptyState>Todavía no tenés ediciones asignadas.</EmptyState>
      </Paper>
    );
  }

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fill, minmax(360px, 1fr))' },
      }}
    >
      {ediciones.map((edicion) => (
        <Paper key={edicion.edicionId} sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Stack spacing={0.5}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
              <Typography variant="h3" sx={{ fontSize: 16, lineHeight: 1.3 }}>
                {edicion.propuesta}
              </Typography>
              <StateChip {...edicionBadge(edicion.estado)} />
            </Stack>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{edicion.edicion}</Typography>
          </Stack>
          <Stack spacing={0.75}>
            <Fact icon={<CalendarDays size={14} />}>
              {formatDate(edicion.inicio)} al {formatDate(edicion.fin)}
            </Fact>
            <Fact icon={<Laptop size={14} />}>{edicion.modalidad}</Fact>
            <Fact icon={<Presentation size={14} />}>
              {edicion.clases === 1 ? '1 clase a tu cargo' : `${edicion.clases} clases a tu cargo`}
            </Fact>
            <Fact icon={<CalendarClock size={14} />}>
              {edicion.proximaClase ? `Próxima clase: ${formatDate(edicion.proximaClase)}` : 'Sin clases próximas'}
            </Fact>
          </Stack>
          <Box sx={{ flex: 1 }} />
          <LinkButton to="/profesor/ediciones/$id" params={{ id: edicion.edicionId }} variant="outlined">
            Ver detalle
          </LinkButton>
        </Paper>
      ))}
    </Box>
  );
}
