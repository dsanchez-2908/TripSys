import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Armchair, Clock, Pencil, Users } from 'lucide-react';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { FieldList } from '../../components/FieldList';
import { PageActions } from '../../components/layout/PageActions';
import { SectionCard } from '../../components/SectionCard';
import { StatCard } from '../../components/StatCard';
import { TabsView } from '../../components/TabsView';
import { cupoText, disponiblesText, ocupacionText } from '../../lib/cupo';
import { formatDate } from '../../lib/format';
import { edicionConsultasLabel } from '../propuestas/propuestas.rules';
import { EdicionAsistenciaPanel } from '../asistencia/EdicionAsistenciaPanel';
import { ClasesAsistenciaPanel } from '../asistencia/ClasesAsistenciaPanel';
import { LinkButton } from '../../components/LinkButton';
import { useMe } from '../session/session.queries';
import { EDICION_LABELS, EdicionEstadoChip } from '../status/StatusChips';
import { EdicionFormDialog } from './EdicionFormDialog';
import { edicionQueryOptions, useChangeEdicionEstado } from './ediciones.queries';
import {
  canManageEdiciones,
  canSeeEdicionDetalle,
  edicionEditable,
  nextEstados,
  TRANSITION_LABELS,
  TRANSITION_WARNINGS,
} from './ediciones.rules';
import { CronogramaTab, EdicionArancelTab, InscriptosTab, OfertasTab } from './EdicionTabs';
import { detailTo } from '../session/backoffice';
import type { EdicionEstado } from '../../api/ediciones';

/** Detalle de una edición: indicadores de cupo, estado y pestañas según el rol. */
export function EdicionDetailPage({ id }: { id: number }) {
  const { role } = useMe();
  const { data: edicion } = useSuspenseQuery(edicionQueryOptions(id));
  const changeEstado = useChangeEdicionEstado(id);
  const canManage = canManageEdiciones(role);
  const detalle = canSeeEdicionDetalle(role);
  const flexible = edicion.modoInscripcion === 'FLEXIBLE';

  const transition = async (estado: EdicionEstado) => {
    const warning = TRANSITION_WARNINGS[estado];
    const confirmed = await ConfirmDialog.call({
      title: TRANSITION_LABELS[estado],
      message: `La edición pasa de ${EDICION_LABELS[edicion.estado]} a ${EDICION_LABELS[estado]}.${warning ? ` ${warning}` : ''}`,
      confirmLabel: TRANSITION_LABELS[estado],
      destructive: estado === 'CANCELADA',
    });
    if (!confirmed) return;
    changeEstado.mutate(estado, {
      onSuccess: () => notify.success(`La edición ahora está ${EDICION_LABELS[estado].toLowerCase()}.`),
      onError: (error) => notify.error(error.message),
    });
  };

  return (
    <>
      {canManage && edicionEditable(edicion.estado) && (
        <PageActions>
          <Button variant="outlined" startIcon={<Pencil size={16} />} onClick={() => EdicionFormDialog.call({ edicion })}>
            Editar edición
          </Button>
        </PageActions>
      )}
      <Stack spacing={3}>
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            sx={{ alignItems: { md: 'center' }, justifyContent: 'space-between' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <Typography variant="h2" sx={{ fontSize: 20 }}>
                  {edicion.nombre}
                </Typography>
                <EdicionEstadoChip estado={edicion.estado} />
              </Stack>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {edicion.propuestaCodigo} · {edicion.propuesta} · {formatDate(edicion.inicio)} –{' '}
                {formatDate(edicion.fin)}
              </Typography>
            </Box>
            {canManage && nextEstados(edicion.estado).length > 0 && (
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {nextEstados(edicion.estado).map((estado) => (
                  <Button
                    key={estado}
                    variant={estado === 'CANCELADA' ? 'outlined' : 'contained'}
                    color={estado === 'CANCELADA' ? 'error' : 'primary'}
                    size="small"
                    disabled={changeEstado.isPending}
                    onClick={() => void transition(estado)}
                  >
                    {TRANSITION_LABELS[estado]}
                  </Button>
                ))}
              </Stack>
            )}
          </Stack>
        </Paper>

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
          <StatCard
            label="Lugares ocupados"
            value={ocupacionText(edicion.ocupados, edicion.cupoMaximo)}
            icon={Users}
            caption="Pendientes de pago y confirmados"
          />
          <StatCard
            label="Disponibles"
            value={disponiblesText(edicion.disponibles)}
            icon={Armchair}
            caption={edicion.disponibles === null ? 'Sin límite de lugares' : 'Lugares libres'}
          />
          <StatCard
            label="En espera"
            value={edicion.enEspera}
            icon={Clock}
            caption={
              edicion.cupoMaximo === null
                ? 'Sin límite: no hay lista de espera'
                : edicion.listaEspera
                  ? 'Admite lista de espera'
                  : 'Sin lista de espera'
            }
          />
        </Box>

        <TabsView
          label="Detalle de la edición"
          tabs={[
            {
              value: 'datos',
              label: 'Datos',
              render: () => (
                <SectionCard title="Datos de la edición">
                  <FieldList
                    items={[
                      {
                        label: 'Propuesta',
                        value: detalle ? (
                          <LinkButton to={detailTo(role, 'propuestas')} params={{ id: edicion.propuestaId }} size="small" sx={{ p: 0, minHeight: 0 }}>
                            {edicion.propuesta}
                          </LinkButton>
                        ) : (
                          edicion.propuesta
                        ),
                      },
                      { label: 'Edición', value: edicion.nombre },
                      { label: 'Inicio', value: formatDate(edicion.inicio) },
                      { label: 'Fin', value: formatDate(edicion.fin) },
                      { label: 'Modalidad', value: edicion.modalidad },
                      { label: 'Cupo máximo', value: cupoText(edicion.cupoMaximo) },
                      { label: 'Lista de espera', value: edicion.cupoMaximo === null ? 'No aplica (sin límite)' : edicion.listaEspera ? 'Sí' : 'No' },
                      { label: 'Consultas de los alumnos', value: edicionConsultasLabel(edicion.consultas) },
                      { label: 'Modo de inscripción', value: flexible ? 'Flexible (por componentes)' : 'Cerrada' },
                      {
                        label: 'Ventana de inscripción',
                        value: `${formatDate(edicion.inscripcionDesde)} – ${formatDate(edicion.inscripcionHasta)}`,
                      },
                      { label: 'Requiere asistencia', value: edicion.requiereAsistencia ? 'Sí' : 'No' },
                      { label: 'Requisitos', value: edicion.requisitos, wide: true },
                      {
                        label: 'Requisitos de beca',
                        value: edicion.requisitosBeca ?? 'Rige el de la propuesta (si lo tiene)',
                        wide: true,
                      },
                    ]}
                  />
                </SectionCard>
              ),
            },
            { value: 'arancel', label: 'Arancel', hidden: !detalle, render: () => <EdicionArancelTab edicion={edicion} canEdit={canManage} /> },
            { value: 'componentes', label: 'Componentes ofrecidos', hidden: !detalle || !flexible, render: () => <OfertasTab edicion={edicion} canEdit={canManage} /> },
            { value: 'cronograma', label: 'Cronograma', hidden: !detalle, render: () => <CronogramaTab edicion={edicion} canEdit={canManage} /> },
            { value: 'inscriptos', label: 'Inscriptos', render: () => <InscriptosTab edicionId={id} espera={false} /> },
            { value: 'espera', label: 'Lista de espera', render: () => <InscriptosTab edicionId={id} espera sinLimite={edicion.cupoMaximo === null} /> },
            {
              value: 'asistencia',
              label: 'Asistencia',
              hidden: !detalle || !edicion.requiereAsistencia,
              render: () => (
                <Stack spacing={3}>
                  <ClasesAsistenciaPanel edicionId={id} />
                  <EdicionAsistenciaPanel edicionId={id} />
                </Stack>
              ),
            },
          ]}
        />
      </Stack>
      <EdicionFormDialog />
    </>
  );
}
