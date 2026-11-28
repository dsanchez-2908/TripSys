import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { createLink } from '@tanstack/react-router';
import { Check, X } from 'lucide-react';
import type { SolicitudBeca } from '../../api/becas';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { LoadingScreen } from '../../components/LoadingScreen';
import { ReasonDialog } from '../../components/ReasonDialog';
import { SectionCard } from '../../components/SectionCard';
import { formatDateTime } from '../../lib/format';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { InscripcionEstadoChip, SolicitudBecaEstadoChip } from '../status/StatusChips';
import { AprobarBecaDialog } from './AprobarBecaDialog';
import { APLICA_A_LABELS, descuentoLabel } from './becas.format';
import { solicitudBecaQueryOptions, useRejectSolicitudBeca } from './becas.queries';
import { canEvaluateBecas, isEvaluable } from './becas.rules';

const RouterLink = createLink(Link);

function Detail({ solicitud, onClose }: { solicitud: SolicitudBeca; onClose: () => void }) {
  const { role } = useMe();
  const reject = useRejectSolicitudBeca();
  const canEvaluate = canEvaluateBecas(role) && isEvaluable(solicitud);

  const onReject = () =>
    ReasonDialog.call({
      title: 'Rechazar solicitud de beca',
      description: 'El alumno recibe un mail con el motivo y paga el arancel completo.',
      label: 'Motivo del rechazo',
      submitLabel: 'Rechazar beca',
      destructive: true,
      successMessage: 'Solicitud de beca rechazada.',
      run: async (motivo) => {
        await reject.mutateAsync({ id: solicitud.id, motivo });
        onClose();
      },
    });

  const onApprove = async () => {
    if (await AprobarBecaDialog.call({ solicitud })) onClose();
  };

  const descuento = descuentoLabel(solicitud);

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
        <SolicitudBecaEstadoChip estado={solicitud.estado} />
        <InscripcionEstadoChip estado={solicitud.inscripcionEstado} />
      </Stack>

      {canEvaluate && (
        <Stack direction="row" spacing={1}>
          <Button variant="contained" startIcon={<Check size={16} />} onClick={() => void onApprove()}>
            Aprobar
          </Button>
          <Button color="error" variant="outlined" startIcon={<X size={16} />} onClick={onReject}>
            Rechazar
          </Button>
        </Stack>
      )}

      <SectionCard title="Solicitud">
        <FieldList
          items={[
            {
              label: 'Alumno',
              value: (
                <RouterLink
                  to={detailTo(role, 'alumnos')}
                  params={{ id: solicitud.alumnoId }}
                  underline="hover"
                  onClick={onClose}
                >
                  {solicitud.alumno}
                </RouterLink>
              ),
            },
            { label: 'DNI', value: solicitud.alumnoDni },
            { label: 'Propuesta', value: solicitud.propuesta },
            { label: 'Edición', value: solicitud.edicion },
            { label: 'Solicitada', value: formatDateTime(solicitud.createdAt) },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="Requisitos vigentes al pedirla"
        description="Es el texto que vio el alumno cuando solicitó la beca."
      >
        <Typography sx={{ fontSize: 14, whiteSpace: 'pre-line' }}>
          {solicitud.requisitos ?? 'No se registraron requisitos.'}
        </Typography>
      </SectionCard>

      <SectionCard title="Lo que cuenta el alumno">
        <Typography sx={{ fontSize: 14, whiteSpace: 'pre-line' }}>{solicitud.descripcion}</Typography>
      </SectionCard>

      {solicitud.estado === 'RECHAZADA' && solicitud.motivo && (
        <Alert severity="error">Motivo del rechazo: {solicitud.motivo}</Alert>
      )}

      {solicitud.estado !== 'PENDIENTE' && (
        <SectionCard title="Resolución">
          <FieldList
            items={[
              ...(solicitud.estado === 'APROBADA'
                ? [
                    { label: 'Descuento', value: descuento },
                    { label: 'Aplica a', value: solicitud.aplicaA ? APLICA_A_LABELS[solicitud.aplicaA] : null },
                    { label: 'Plantilla', value: solicitud.beca },
                    { label: 'Observación', value: solicitud.motivo, wide: true },
                  ]
                : []),
              { label: 'Evaluada por', value: solicitud.evaluadaPor },
              { label: 'Fecha', value: solicitud.evaluadaAt ? formatDateTime(solicitud.evaluadaAt) : null },
            ]}
          />
        </SectionCard>
      )}
    </Stack>
  );
}

type Props = { solicitudId: number | null; onClose: () => void };

/** Drawer con el detalle de una solicitud de beca y las acciones de evaluación. */
export function SolicitudBecaDrawer({ solicitudId, onClose }: Props) {
  const { data, error } = useQuery({
    ...solicitudBecaQueryOptions(solicitudId ?? 0),
    enabled: solicitudId !== null,
  });

  return (
    <>
      <DetailDrawer
        open={solicitudId !== null}
        onClose={onClose}
        title="Solicitud de beca"
        subtitle={data ? `${data.alumno} · ${data.propuesta}` : undefined}
        width={640}
      >
        {data ? (
          <Detail solicitud={data} onClose={onClose} />
        ) : error ? (
          <Alert severity="error">{error.message}</Alert>
        ) : (
          <LoadingScreen variant="inline" />
        )}
      </DetailDrawer>
      <AprobarBecaDialog />
      <ReasonDialog />
    </>
  );
}
