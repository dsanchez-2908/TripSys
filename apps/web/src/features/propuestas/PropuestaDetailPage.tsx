import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus } from 'lucide-react';
import { notify } from '../../components/AppSnackbar';
import { FieldList } from '../../components/FieldList';
import { PageActions } from '../../components/layout/PageActions';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { TabsView } from '../../components/TabsView';
import { formatDate } from '../../lib/format';
import { EdicionFormDialog } from '../ediciones/EdicionFormDialog';
import { edicionesQueryOptions } from '../ediciones/ediciones.queries';
import { canManageEdiciones } from '../ediciones/ediciones.rules';
import { EdicionesTable } from '../ediciones/EdicionesTable';
import { useMe } from '../session/session.queries';
import { ActivoChip } from '../status/StatusChips';
import { ArancelForm } from './ArancelForm';
import { ComponentesTab } from './ComponentesTab';
import { PropuestaFormDialog } from './PropuestaFormDialog';
import {
  propuestaArancelQueryOptions,
  propuestaQueryOptions,
  useSavePropuestaArancel,
} from './propuestas.queries';
import { canManagePropuestas, CONSULTAS_HELP, CONSULTAS_LABELS, MODO_LABELS } from './propuestas.rules';

function ArancelTab({ propuestaId, nombre, canEdit }: { propuestaId: number; nombre: string; canEdit: boolean }) {
  const { data: arancel } = useSuspenseQuery(propuestaArancelQueryOptions(propuestaId));
  const save = useSavePropuestaArancel(propuestaId);

  return (
    <SectionCard
      title="Arancel de la propuesta"
      description="Es el arancel vigente de todas las ediciones que no tengan uno propio."
    >
      <Stack spacing={2}>
        {!arancel && (
          <Alert severity="warning">
            La propuesta todavía no tiene arancel: no se pueden abrir ediciones sin uno.
          </Alert>
        )}
        <ArancelForm
          key={arancel ? JSON.stringify(arancel) : 'sin-arancel'}
          arancel={arancel}
          defaultName={`Arancel ${nombre}`}
          canEdit={canEdit}
          pending={save.isPending}
          error={save.error}
          onSubmit={(input) =>
            save.mutate(input, { onSuccess: () => notify.success('Arancel de la propuesta guardado.') })
          }
        />
      </Stack>
    </SectionCard>
  );
}

function EdicionesTab({ propuestaId }: { propuestaId: number }) {
  const { role } = useMe();
  const { data } = useSuspenseQuery(edicionesQueryOptions);
  const rows = data.filter((edicion) => edicion.propuestaId === propuestaId);

  return (
    <SectionCard
      title={`Ediciones (${rows.length})`}
      actions={
        canManageEdiciones(role) && (
          <Button
            size="small"
            variant="contained"
            startIcon={<Plus size={14} />}
            onClick={() => EdicionFormDialog.call({ propuestaId })}
          >
            Nueva edición
          </Button>
        )
      }
    >
      <EdicionesTable ediciones={rows} role={role} hidePropuesta fit="content" />
      <EdicionFormDialog />
    </SectionCard>
  );
}

/** Detalle de una propuesta: datos, componentes, arancel y ediciones. */
export function PropuestaDetailPage({ id }: { id: number }) {
  const { role } = useMe();
  const { data: propuesta } = useSuspenseQuery(propuestaQueryOptions(id));
  const canEdit = canManagePropuestas(role);

  return (
    <>
      {canEdit && (
        <PageActions>
          <Button
            variant="outlined"
            startIcon={<Pencil size={16} />}
            onClick={() => PropuestaFormDialog.call({ propuesta })}
          >
            Editar propuesta
          </Button>
        </PageActions>
      )}
      <Stack spacing={3}>
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <Typography variant="h2" sx={{ fontSize: 20 }}>
                {propuesta.nombre}
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {propuesta.codigo} · {propuesta.tipo} · {propuesta.modalidad} · {propuesta.duracion}
              </Typography>
            </div>
            <Stack direction="row" spacing={1}>
              <StateChip
                tone={propuesta.modoInscripcion === 'FLEXIBLE' ? 'info' : 'neutral'}
                label={propuesta.modoInscripcion === 'FLEXIBLE' ? 'Flexible' : 'Cerrada'}
              />
              <ActivoChip activo={propuesta.activa} />
            </Stack>
          </Stack>
        </Paper>
        <TabsView
          label="Detalle de la propuesta"
          tabs={[
            {
              value: 'datos',
              label: 'Datos',
              render: () => (
                <SectionCard title="Datos de la propuesta">
                  <FieldList
                    items={[
                      { label: 'Código', value: propuesta.codigo },
                      { label: 'Nombre', value: propuesta.nombre },
                      { label: 'Tipo', value: propuesta.tipo },
                      { label: 'Modalidad', value: propuesta.modalidad },
                      { label: 'Duración', value: propuesta.duracion },
                      { label: 'Modo de inscripción', value: MODO_LABELS[propuesta.modoInscripcion] },
                      { label: 'Asistencia', value: propuesta.requiereAsistencia ? 'Requiere tomar asistencia' : 'No requiere asistencia' },
                      { label: 'Componentes', value: propuesta.cantidadComponentes },
                      {
                        label: 'Consultas de los alumnos',
                        value: `${CONSULTAS_LABELS[propuesta.consultas]} · ${CONSULTAS_HELP[propuesta.consultas]}`,
                        wide: true,
                      },
                      { label: 'Descripción', value: propuesta.descripcion, wide: true },
                      { label: 'Requisitos', value: propuesta.requisitos, wide: true },
                      { label: 'Requisitos de beca', value: propuesta.requisitosBeca ?? 'No ofrece becas', wide: true },
                      { label: 'Alta', value: formatDate(propuesta.createdAt) },
                    ]}
                  />
                </SectionCard>
              ),
            },
            {
              value: 'componentes',
              label: 'Componentes',
              render: () => <ComponentesTab propuesta={propuesta} canEdit={canEdit} />,
            },
            {
              value: 'arancel',
              label: 'Arancel',
              render: () => <ArancelTab propuestaId={id} nombre={propuesta.nombre} canEdit={canEdit} />,
            },
            { value: 'ediciones', label: 'Ediciones', render: () => <EdicionesTab propuestaId={id} /> },
          ]}
        />
      </Stack>
      <PropuestaFormDialog />
    </>
  );
}
