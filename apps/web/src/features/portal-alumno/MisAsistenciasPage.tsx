import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarX2 } from 'lucide-react';
import type { MiAsistencia } from '../../api/portal-alumno';
import { EmptyState, Section } from '../../components/Section';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { misAsistenciasQueryOptions } from './alumno.queries';

/** Faltas totales y por edición, más el detalle de cada clase con asistencia registrada. */
export function MisAsistenciasPage() {
  const { data } = useSuspenseQuery(misAsistenciasQueryOptions);
  const clasesPorEdicion = new Map<number, MiAsistencia[]>();
  for (const registro of data.registros) {
    clasesPorEdicion.set(registro.edicionId, [
      ...(clasesPorEdicion.get(registro.edicionId) ?? []),
      registro,
    ]);
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 960, width: '100%' }}>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fill, minmax(240px, 1fr))' },
        }}
      >
        <StatCard
          label="Faltas totales"
          value={data.faltasTotales}
          icon={CalendarX2}
          caption="Las ausencias justificadas no cuentan como falta."
        />
        {data.porEdicion.map((edicion) => (
          <StatCard
            key={edicion.edicionId}
            label={edicion.edicion}
            value={edicion.faltas}
            icon={CalendarX2}
            caption={edicion.faltas === 1 ? 'Falta en esta edición' : 'Faltas en esta edición'}
          />
        ))}
      </Box>

      {data.registros.length === 0 ? (
        <Paper>
          <EmptyState>Todavía no hay asistencias registradas en tus clases.</EmptyState>
        </Paper>
      ) : (
        [...clasesPorEdicion.entries()].map(([edicionId, registros]) => (
          <Section
            key={edicionId}
            title={`${registros[0].propuesta} · ${registros[0].edicion}`}
            flush
          >
            <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
              {registros.map((registro) => (
                <Stack
                  key={registro.claseId}
                  direction="row"
                  spacing={2}
                  sx={{
                    px: { xs: 2, sm: 2.5 },
                    py: 1.25,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
                      Clase {registro.numero} · {formatDate(registro.fecha)}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                      {registro.tema ?? 'Sin tema'}
                      {registro.observacion ? ` · ${registro.observacion}` : ''}
                    </Typography>
                  </Box>
                  <StateChip
                    tone={registro.cuentaFalta ? 'error' : 'success'}
                    label={registro.estado}
                  />
                </Stack>
              ))}
            </Stack>
          </Section>
        ))
      )}
    </Stack>
  );
}
