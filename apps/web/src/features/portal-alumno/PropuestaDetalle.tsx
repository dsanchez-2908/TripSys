import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarDays, Clock, Users, Wallet } from 'lucide-react';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours } from '../../lib/schedule';
import { propuestaQueryOptions } from './alumno.queries';
import { EnrolledDialog, useEnrollFlow } from './enroll-flow';
import { AccionButton, cupoLabel, Fact } from './PropuestasPage';
import { ACCION_HINT, arancelSummary } from './portal-alumno.rules';

/** Detalle de una edición abierta: descripción, componentes con su cupo y cronograma con docentes. */
export function PropuestaDetalle({ edicionId }: { edicionId: number }) {
  const { data: propuesta } = useSuspenseQuery(propuestaQueryOptions(edicionId));
  const { run, pending } = useEnrollFlow();
  const hint = ACCION_HINT[propuesta.accion];

  return (
    <Stack spacing={2} sx={{ maxWidth: 1000, width: '100%' }}>
      <Paper sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={3}
          sx={{ justifyContent: 'space-between' }}
        >
          <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
              <Chip size="small" label={propuesta.tipo} />
              <Chip size="small" variant="outlined" label={propuesta.modalidad} />
              {propuesta.modoInscripcion === 'FLEXIBLE' && (
                <Chip size="small" variant="outlined" label="Inscripción flexible" />
              )}
            </Stack>
            <Box>
              <Typography variant="h2" sx={{ fontSize: 22 }}>
                {propuesta.propuesta}
              </Typography>
              <Typography sx={{ color: 'text.secondary' }}>{propuesta.edicion}</Typography>
            </Box>
            <Stack spacing={0.75}>
              <Fact icon={<Clock size={14} />}>{propuesta.duracion}</Fact>
              <Fact icon={<CalendarDays size={14} />}>
                {formatDate(propuesta.inicio)} al {formatDate(propuesta.fin)} · inscripción hasta el{' '}
                {formatDate(propuesta.inscripcionHasta)}
              </Fact>
              <Fact icon={<Users size={14} />}>{cupoLabel(propuesta)}</Fact>
              <Fact icon={<Wallet size={14} />}>{arancelSummary(propuesta.arancel)}</Fact>
            </Stack>
          </Stack>
          <Stack spacing={1} sx={{ width: { xs: '100%', md: 260 }, flexShrink: 0, alignSelf: 'flex-start' }}>
            <AccionButton
              propuesta={propuesta}
              pending={pending}
              onEnroll={() => run(propuesta)}
              fullWidth
            />
            {hint && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{hint}</Typography>}
          </Stack>
        </Stack>
      </Paper>

      {propuesta.descripcion && (
        <Section title="Descripción">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{propuesta.descripcion}</Typography>
        </Section>
      )}

      {propuesta.requisitos && (
        <Section title="Requisitos">
          <Typography sx={{ whiteSpace: 'pre-line' }}>{propuesta.requisitos}</Typography>
        </Section>
      )}

      {propuesta.componentes.length > 0 && (
        <Section
          title="Componentes"
          description={
            propuesta.modoInscripcion === 'FLEXIBLE'
              ? 'Una vez inscripto elegís cuáles cursar, según el cupo de cada uno.'
              : undefined
          }
          flush
        >
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Componente</TableCell>
                  <TableCell>Período</TableCell>
                  <TableCell>Cupo</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {propuesta.componentes.map((oferta) => (
                  <TableRow key={oferta.id}>
                    <TableCell sx={{ fontWeight: 500 }}>
                      {oferta.componente}
                      {oferta.obligatorio && (
                        <Typography component="span" sx={{ ml: 1, fontSize: 12, color: 'text.secondary' }}>
                          Obligatorio
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {oferta.inicio && oferta.fin
                        ? `${formatDate(oferta.inicio)} al ${formatDate(oferta.fin)}`
                        : '—'}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {oferta.disponibles > 0
                        ? `${oferta.disponibles} de ${oferta.cupoMaximo} disponibles`
                        : 'Sin cupo'}
                    </TableCell>
                    <TableCell>
                      {oferta.disponibles === 0 && (
                        <StateChip
                          tone={oferta.listaEspera ? 'info' : 'neutral'}
                          label={oferta.listaEspera ? 'Con lista de espera' : 'Completo'}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Section>
      )}

      <Section title="Cronograma de clases" flush>
        {propuesta.clases.length === 0 ? (
          <EmptyState>Todavía no hay clases cargadas en el cronograma.</EmptyState>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>N.º</TableCell>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Horario</TableCell>
                  <TableCell>Tema</TableCell>
                  <TableCell>Docente</TableCell>
                  <TableCell>Lugar</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {propuesta.clases.map((clase) => (
                  <TableRow key={clase.id}>
                    <TableCell>{clase.numero}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(clase.fecha)}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {formatHours(clase.horaInicio, clase.horaFin)}
                    </TableCell>
                    <TableCell>
                      {clase.tema ?? '—'}
                      {clase.componente && (
                        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                          {clase.componente}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>{clase.profesor}</TableCell>
                    <TableCell>{clase.lugar ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Section>
      <EnrolledDialog />
    </Stack>
  );
}
