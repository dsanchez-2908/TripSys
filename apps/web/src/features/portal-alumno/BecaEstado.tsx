import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import type { MiInscripcion } from '../../api/portal-alumno';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { becaBadge, sinNadaQuePagar } from './portal-alumno.rules';

export const BECA_EN_EVALUACION =
  'Tu solicitud de beca está en evaluación. Te avisamos por mail cuando se resuelva; tu vacante está reservada.';

/** Chip con el estado de la solicitud de beca de una inscripción (nada si no hay o fue cancelada). */
export function BecaChip({ inscripcion }: { inscripcion: Pick<MiInscripcion, 'solicitudBeca'> }) {
  const badge = becaBadge(inscripcion.solicitudBeca);
  return badge ? <StateChip {...badge} /> : null;
}

/** Aviso según el estado de la beca: en evaluación, rechazada (con motivo) o sin nada que pagar. */
export function BecaAviso({ inscripcion }: { inscripcion: MiInscripcion }) {
  const solicitud = inscripcion.solicitudBeca;
  if (!solicitud) return null;

  if (solicitud.estado === 'PENDIENTE') return <Alert severity="info">{BECA_EN_EVALUACION}</Alert>;

  if (solicitud.estado === 'RECHAZADA') {
    return (
      <Alert severity="warning">
        <Typography sx={{ fontSize: 14 }}>
          Tu solicitud de beca fue rechazada{solicitud.motivo ? `. Motivo: ${solicitud.motivo}` : '.'}
        </Typography>
        {inscripcion.estado === 'PENDIENTE_PAGO' && inscripcion.reservaVence && (
          <Typography sx={{ fontSize: 14 }}>
            Tu vacante sigue reservada hasta el {formatDate(inscripcion.reservaVence)}: podés informar
            el pago completo.
          </Typography>
        )}
      </Alert>
    );
  }

  if (solicitud.estado === 'APROBADA' && sinNadaQuePagar(inscripcion)) {
    return <Alert severity="success">Con tu beca no tenés nada que pagar.</Alert>;
  }

  return null;
}
