import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { createLink } from '@tanstack/react-router';
import { Ban, MessageSquareReply, Pencil } from 'lucide-react';
import type { Consulta } from '../../api/consultas';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { LoadingScreen } from '../../components/LoadingScreen';
import { SectionCard } from '../../components/SectionCard';
import { formatDateTime } from '../../lib/format';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { ConsultaEstadoChip } from '../status/StatusChips';
import { consultaQueryOptions, useDescartarConsulta } from './consultas.queries';
import { canManageConsultas, puedeDescartar, puedeResponder } from './consultas.rules';
import { ResponderConsultaDialog } from './ResponderConsultaDialog';

const RouterLink = createLink(Link);

function Detail({ consulta, onClose }: { consulta: Consulta; onClose: () => void }) {
  const { role } = useMe();
  const descartar = useDescartarConsulta();
  const canManage = canManageConsultas(role);
  const respondida = consulta.estado === 'RESPONDIDA';

  const onResponder = () => void ResponderConsultaDialog.call({ consulta });

  const onDescartar = async () => {
    const confirmed = await ConfirmDialog.call({
      title: 'Descartar consulta',
      message:
        'La consulta deja de verse para los demás alumnos y no se puede responder. Usalo para moderar consultas inapropiadas.',
      confirmLabel: 'Descartar',
      destructive: true,
    });
    if (!confirmed) return;
    descartar.mutate(consulta.id, {
      onSuccess: () => {
        notify.success('Consulta descartada.');
        onClose();
      },
      onError: (error) => notify.error(error.message),
    });
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <ConsultaEstadoChip estado={consulta.estado} />
      </Stack>

      {canManage && (puedeResponder(consulta) || puedeDescartar(consulta)) && (
        <Stack direction="row" spacing={1}>
          {puedeResponder(consulta) && (
            <Button
              variant="contained"
              startIcon={respondida ? <Pencil size={16} /> : <MessageSquareReply size={16} />}
              onClick={onResponder}
            >
              {respondida ? 'Editar respuesta' : 'Responder'}
            </Button>
          )}
          {puedeDescartar(consulta) && (
            <Button
              color="error"
              variant="outlined"
              startIcon={<Ban size={16} />}
              disabled={descartar.isPending}
              onClick={() => void onDescartar()}
            >
              Descartar
            </Button>
          )}
        </Stack>
      )}

      <SectionCard title="Consulta">
        <FieldList
          items={[
            {
              label: 'Alumno',
              value: (
                <RouterLink
                  to={detailTo(role, 'alumnos')}
                  params={{ id: consulta.alumnoId }}
                  underline="hover"
                  onClick={onClose}
                >
                  {consulta.alumno}
                </RouterLink>
              ),
            },
            { label: 'DNI', value: consulta.alumnoDni },
            {
              label: 'Propuesta',
              value: (
                <RouterLink
                  to={detailTo(role, 'propuestas')}
                  params={{ id: consulta.propuestaId }}
                  underline="hover"
                  onClick={onClose}
                >
                  {consulta.propuesta}
                </RouterLink>
              ),
            },
            {
              label: 'Edición',
              value: (
                <RouterLink
                  to={detailTo(role, 'ediciones')}
                  params={{ id: consulta.edicionId }}
                  underline="hover"
                  onClick={onClose}
                >
                  {consulta.edicion}
                </RouterLink>
              ),
            },
            { label: 'Fecha', value: formatDateTime(consulta.createdAt) },
          ]}
        />
      </SectionCard>

      <SectionCard title="Pregunta del alumno">
        <Typography sx={{ fontSize: 14, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
          {consulta.pregunta}
        </Typography>
      </SectionCard>

      {consulta.estado === 'DESCARTADA' && (
        <Alert severity="info">
          Consulta descartada: dejó de verse para los demás alumnos y no admite respuesta.
        </Alert>
      )}

      {respondida && (
        <SectionCard title="Respuesta">
          <Stack spacing={2}>
            <Typography sx={{ fontSize: 14, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
              {consulta.respuesta}
            </Typography>
            <FieldList
              items={[
                { label: 'Respondida por', value: consulta.respondidaPor },
                {
                  label: 'Fecha',
                  value: consulta.respondidaAt ? formatDateTime(consulta.respondidaAt) : null,
                },
              ]}
            />
          </Stack>
        </SectionCard>
      )}
    </Stack>
  );
}

type Props = { consultaId: number | null; onClose: () => void };

/** Drawer con el detalle de una consulta y las acciones de moderación y respuesta. */
export function ConsultaDrawer({ consultaId, onClose }: Props) {
  const { data, error } = useQuery({
    ...consultaQueryOptions(consultaId ?? 0),
    enabled: consultaId !== null,
  });

  return (
    <>
      <DetailDrawer
        open={consultaId !== null}
        onClose={onClose}
        title="Consulta de alumno"
        subtitle={data ? `${data.alumno} · ${data.propuesta}` : undefined}
        width={640}
      >
        {data ? (
          <Detail consulta={data} onClose={onClose} />
        ) : error ? (
          <Alert severity="error">{error.message}</Alert>
        ) : (
          <LoadingScreen variant="inline" />
        )}
      </DetailDrawer>
      <ResponderConsultaDialog />
    </>
  );
}
