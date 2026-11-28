import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { CalendarDays, Clock, Laptop, Users, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PropuestaDisponible } from '../../api/portal-alumno';
import { LinkButton } from '../../components/LinkButton';
import { EmptyState } from '../../components/Section';
import { formatDate } from '../../lib/format';
import { propuestasQueryOptions } from './alumno.queries';
import { SolicitarBecaDialog, useSolicitarBecaFlow } from './beca-flow';
import { CupoChip } from './CupoChip';
import { EnrolledDialog, useEnrollFlow } from './enroll-flow';
import { ACCION_HINT, arancelSummary, becaTargetOf } from './portal-alumno.rules';

export function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', color: 'text.secondary' }}>
      <Box sx={{ pt: '3px', display: 'flex' }}>{icon}</Box>
      <Typography component="div" sx={{ fontSize: 13, color: 'text.primary' }}>
        {children}
      </Typography>
    </Stack>
  );
}

type AccionButtonProps = {
  propuesta: PropuestaDisponible;
  pending: boolean;
  onEnroll: () => void;
  fullWidth?: boolean;
};

/** El botón sale de `accion` (la decide el API): inscribirme, lista de espera, sin cupo o ver inscripción. */
export function AccionButton({ propuesta, pending, onEnroll, fullWidth }: AccionButtonProps) {
  switch (propuesta.accion) {
    case 'INSCRIBIRME':
      return (
        <Button variant="contained" fullWidth={fullWidth} disabled={pending} onClick={onEnroll}>
          Inscribirme
        </Button>
      );
    case 'LISTA_ESPERA':
      return (
        <Button variant="outlined" fullWidth={fullWidth} disabled={pending} onClick={onEnroll}>
          Anotarme en lista de espera
        </Button>
      );
    case 'SIN_CUPO':
      return (
        <Button variant="outlined" fullWidth={fullWidth} disabled>
          Sin cupo
        </Button>
      );
    case 'YA_INSCRIPTO':
      return (
        <LinkButton to="/alumno/mis-propuestas" variant="outlined" fullWidth={fullWidth}>
          Ver mi inscripción
        </LinkButton>
      );
  }
}

function PropuestaCard({ propuesta }: { propuesta: PropuestaDisponible }) {
  const { run, pending } = useEnrollFlow();
  const { run: runBeca } = useSolicitarBecaFlow();
  const navigate = useNavigate();
  const hint = ACCION_HINT[propuesta.accion];
  const becaTarget = becaTargetOf(propuesta, undefined);

  async function solicitarBeca() {
    if (!becaTarget || !propuesta.requisitosBeca) return;
    const sent = await runBeca({
      propuesta: propuesta.propuesta,
      edicion: propuesta.edicion,
      requisitos: propuesta.requisitosBeca,
      target: becaTarget,
    });
    if (sent) await navigate({ to: '/alumno/mis-propuestas' });
  }

  return (
    <Paper sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Stack spacing={1}>
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
          <Chip size="small" label={propuesta.tipo} />
          <Chip size="small" variant="outlined" label={propuesta.modalidad} />
        </Stack>
        <Typography variant="h3" sx={{ fontSize: 16, lineHeight: 1.3 }}>
          <Link
            to="/alumno/propuestas/$edicionId"
            params={{ edicionId: propuesta.edicionId }}
            style={{ color: 'inherit', textDecoration: 'none' }}
          >
            {propuesta.propuesta}
          </Link>
        </Typography>
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{propuesta.edicion}</Typography>
      </Stack>
      <Stack spacing={0.75}>
        <Fact icon={<Clock size={14} />}>{propuesta.duracion}</Fact>
        <Fact icon={<CalendarDays size={14} />}>
          {formatDate(propuesta.inicio)} al {formatDate(propuesta.fin)} · inscripción hasta el{' '}
          {formatDate(propuesta.inscripcionHasta)}
        </Fact>
        <Fact icon={<Users size={14} />}>
          <CupoChip cupo={propuesta.cupo} />
        </Fact>
        <Fact icon={<Wallet size={14} />}>{arancelSummary(propuesta.arancel)}</Fact>
        {propuesta.modoInscripcion === 'FLEXIBLE' && (
          <Fact icon={<Laptop size={14} />}>Elegís los componentes que querés cursar</Fact>
        )}
      </Stack>
      {propuesta.requisitos && (
        <Typography
          sx={{
            fontSize: 12,
            color: 'text.secondary',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          Requisitos: {propuesta.requisitos}
        </Typography>
      )}
      <Box sx={{ flex: 1 }} />
      {hint && (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{hint}</Typography>
      )}
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        <LinkButton
          to="/alumno/propuestas/$edicionId"
          params={{ edicionId: propuesta.edicionId }}
          color="inherit"
          sx={{ flexShrink: 0 }}
        >
          Ver detalle
        </LinkButton>
        {becaTarget && (
          <Button color="inherit" sx={{ flexShrink: 0 }} onClick={solicitarBeca}>
            Solicitar beca
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <AccionButton propuesta={propuesta} pending={pending} onEnroll={() => run(propuesta)} />
      </Stack>
    </Paper>
  );
}

/** Propuestas con inscripción abierta, en tarjetas. */
export function PropuestasPage() {
  const { data: propuestas } = useSuspenseQuery(propuestasQueryOptions);

  if (propuestas.length === 0) {
    return (
      <Paper>
        <EmptyState>Por ahora no hay propuestas con inscripción abierta. Volvé a consultar pronto.</EmptyState>
      </Paper>
    );
  }

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fill, minmax(340px, 1fr))' },
          alignItems: 'stretch',
        }}
      >
        {propuestas.map((propuesta) => (
          <PropuestaCard key={propuesta.edicionId} propuesta={propuesta} />
        ))}
      </Box>
      <EnrolledDialog />
      <SolicitarBecaDialog />
    </>
  );
}
