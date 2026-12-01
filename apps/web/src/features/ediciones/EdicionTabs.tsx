import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Clase, Edicion, Oferta } from '../../api/ediciones';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { FieldList } from '../../components/FieldList';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import { InscripcionDrawer } from '../inscripciones/InscripcionDrawer';
import { inscripcionesQueryOptions } from '../inscripciones/inscripciones.queries';
import { InscripcionesTable } from '../inscripciones/InscripcionesTable';
import { ArancelForm } from '../propuestas/ArancelForm';
import { ARANCEL_TIPO_LABELS, arancelTotal } from '../propuestas/propuestas.rules';
import { ActivoChip } from '../status/StatusChips';
import { ClaseDialog } from './ClaseDialog';
import { ClaseVirtualLinks } from './ClaseVirtualLinks';
import {
  clasesQueryOptions,
  edicionArancelQueryOptions,
  ofertasQueryOptions,
  useDeleteClase,
  useSaveEdicionArancel,
} from './ediciones.queries';
import { edicionEditable } from './ediciones.rules';
import { OfertaDialog } from './OfertaDialog';

const timeRange = (clase: Clase) => `${clase.horaInicio.slice(0, 5)} – ${clase.horaFin.slice(0, 5)}`;

/** Cronograma: cada clase tiene su propio docente, así que una edición puede tener varios. */
export function CronogramaTab({ edicion, canEdit }: { edicion: Edicion; canEdit: boolean }) {
  const { data: clases } = useSuspenseQuery(clasesQueryOptions(edicion.id));
  const { data: ofertas } = useSuspenseQuery(ofertasQueryOptions(edicion.id));
  const remove = useDeleteClase();
  const flexible = edicion.modoInscripcion === 'FLEXIBLE';
  const editable = canEdit && edicionEditable(edicion.estado);
  const ordered = [...clases].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.horaInicio.localeCompare(b.horaInicio));

  const docentes = new Map<number, { nombre: string; clases: number }>();
  for (const clase of clases) {
    const current = docentes.get(clase.profesorId) ?? { nombre: clase.profesor, clases: 0 };
    docentes.set(clase.profesorId, { ...current, clases: current.clases + 1 });
  }

  const columns: GridColDef<Clase>[] = [
    { field: 'numero', headerName: 'N°', width: 70 },
    { field: 'fecha', headerName: 'Fecha', width: 110, valueGetter: (value: string) => formatDate(value) },
    { field: 'horario', headerName: 'Horario', width: 130, valueGetter: (_value, row) => timeRange(row) },
    { field: 'profesor', headerName: 'Docente', flex: 1, minWidth: 180 },
    ...(flexible
      ? [
          {
            field: 'componente',
            headerName: 'Componente',
            flex: 1,
            minWidth: 160,
            valueGetter: (value: string | null) => value ?? 'General',
          } as GridColDef<Clase>,
        ]
      : []),
    { field: 'tema', headerName: 'Tema', flex: 1, minWidth: 160, valueGetter: (value: string | null) => value ?? '—' },
    { field: 'lugar', headerName: 'Lugar', width: 150, valueGetter: (value: string | null) => value ?? '—' },
    {
      field: 'esVirtual',
      headerName: 'Virtual',
      width: 300,
      valueGetter: (_value, row) =>
        row.esVirtual ? `Virtual ${row.linkProfesor ?? ''} ${row.linkAlumnos ?? ''}` : '—',
      renderCell: ({ row }) => (
        <ClaseVirtualLinks
          esVirtual={row.esVirtual}
          linkProfesor={row.linkProfesor}
          linkAlumnos={row.linkAlumnos}
        />
      ),
    },
  ];

  const rowActions = editable
    ? (clase: Clase): RowAction[] => [
        {
          label: 'Editar',
          icon: Pencil,
          onSelect: () => ClaseDialog.call({ edicionId: edicion.id, clase, ofertas: flexible ? ofertas : undefined }),
        },
        {
          label: 'Eliminar',
          icon: Trash2,
          tone: 'destructive',
          onSelect: async () => {
            const confirmed = await ConfirmDialog.call({
              title: 'Eliminar clase',
              message: `Se elimina la clase ${clase.numero} del ${formatDate(clase.fecha)}. Si ya tiene asistencia cargada no se puede borrar.`,
              confirmLabel: 'Eliminar',
              destructive: true,
            });
            if (!confirmed) return;
            remove.mutate(clase.id, {
              onSuccess: () => notify.success('Clase eliminada.'),
              onError: (error) => notify.error(error.message),
            });
          },
        },
      ]
    : undefined;

  return (
    <>
      <Stack spacing={3}>
        <SectionCard
          title={`Docentes de la edición (${docentes.size})`}
          description="Cada clase del cronograma puede tener un docente distinto."
        >
          {docentes.size === 0 ? (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              Todavía no hay clases ni docentes asignados.
            </Typography>
          ) : (
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {[...docentes.values()].map((docente) => (
                <StateChip
                  key={docente.nombre}
                  tone="info"
                  label={`${docente.nombre} · ${docente.clases} ${docente.clases === 1 ? 'clase' : 'clases'}`}
                />
              ))}
            </Stack>
          )}
        </SectionCard>
        <SectionCard
          title={`Cronograma (${clases.length} clases)`}
          actions={
            editable && (
              <Button
                size="small"
                variant="contained"
                startIcon={<Plus size={14} />}
                onClick={() => ClaseDialog.call({ edicionId: edicion.id, ofertas: flexible ? ofertas : undefined })}
              >
                Nueva clase
              </Button>
            )
          }
        >
          <DataTable
            density="standard"
            rowHeight={56}
            rows={ordered}
            columns={columns}
            rowActions={rowActions}
            fit="content"
            emptyMessage="La edición todavía no tiene clases cargadas."
          />
        </SectionCard>
      </Stack>
      <ClaseDialog />
    </>
  );
}

/** Componentes ofrecidos en una edición de propuesta flexible, cada uno con su cupo. */
export function OfertasTab({ edicion, canEdit }: { edicion: Edicion; canEdit: boolean }) {
  const { data: ofertas } = useSuspenseQuery(ofertasQueryOptions(edicion.id));
  const editable = canEdit && edicionEditable(edicion.estado);

  const columns: GridColDef<Oferta>[] = [
    { field: 'componente', headerName: 'Componente', flex: 1, minWidth: 200 },
    {
      field: 'obligatorio',
      headerName: 'Tipo',
      width: 120,
      valueGetter: (value: boolean) => (value ? 'Obligatorio' : 'Opcional'),
    },
    {
      field: 'inicio',
      headerName: 'Período',
      width: 190,
      valueGetter: (_value, row) =>
        row.inicio || row.fin ? `${formatDate(row.inicio)} – ${formatDate(row.fin)}` : 'Toda la edición',
    },
    { field: 'cupoMaximo', headerName: 'Cupo', width: 80, align: 'right', headerAlign: 'right' },
    { field: 'ocupados', headerName: 'Ocupados', width: 100, align: 'right', headerAlign: 'right' },
    { field: 'disponibles', headerName: 'Libres', width: 90, align: 'right', headerAlign: 'right' },
    { field: 'enEspera', headerName: 'En espera', width: 100, align: 'right', headerAlign: 'right' },
    {
      field: 'activo',
      headerName: 'Estado',
      width: 110,
      renderCell: ({ row }) => <ActivoChip activo={row.activo} />,
      valueGetter: (_value, row) => (row.activo ? 'Activo' : 'Inactivo'),
    },
  ];

  const offeredComponentIds = ofertas.map((oferta) => oferta.componenteId);
  const rowActions = editable
    ? (oferta: Oferta): RowAction[] => [
        {
          label: 'Editar',
          icon: Pencil,
          onSelect: () =>
            OfertaDialog.call({ edicionId: edicion.id, propuestaId: edicion.propuestaId, oferta, offeredComponentIds }),
        },
      ]
    : undefined;

  return (
    <>
      <SectionCard
        title="Componentes ofrecidos"
        description="Propuesta flexible: cada componente se ofrece con su propio cupo y lista de espera."
        actions={
          editable && (
            <Button
              size="small"
              variant="contained"
              startIcon={<Plus size={14} />}
              onClick={() =>
                OfertaDialog.call({ edicionId: edicion.id, propuestaId: edicion.propuestaId, offeredComponentIds })
              }
            >
              Ofrecer componente
            </Button>
          )
        }
      >
        <DataTable
          rows={ofertas}
          columns={columns}
          rowActions={rowActions}
          fit="content"
          hideFooter
          emptyMessage="Todavía no se ofreció ningún componente en esta edición."
        />
      </SectionCard>
      <OfertaDialog />
    </>
  );
}

/** Arancel de la edición: el propio (si lo hay) o el vigente heredado de la propuesta. */
export function EdicionArancelTab({ edicion, canEdit }: { edicion: Edicion; canEdit: boolean }) {
  const { data } = useSuspenseQuery(edicionArancelQueryOptions(edicion.id));
  const save = useSaveEdicionArancel(edicion.id);
  const [editing, setEditing] = useState(false);
  const editable = canEdit && edicionEditable(edicion.estado);
  const vigente = data.vigente;

  return (
    <Stack spacing={3}>
      <SectionCard title="Arancel vigente" description={data.propio ? 'La edición usa su arancel propio.' : 'La edición hereda el arancel de la propuesta.'}>
        {vigente ? (
          <FieldList
            items={[
              { label: 'Nombre', value: vigente.nombre },
              { label: 'Tipo', value: ARANCEL_TIPO_LABELS[vigente.tipo] },
              { label: 'Origen', value: data.propio ? 'Propio de la edición' : 'Heredado de la propuesta' },
              { label: 'Matrícula', value: vigente.importeMatricula ? formatMoney(vigente.importeMatricula) : null },
              { label: 'Arancel único', value: vigente.importeUnico ? formatMoney(vigente.importeUnico) : null },
              {
                label: 'Cuotas',
                value: vigente.cantidadCuotas
                  ? `${vigente.cantidadCuotas} × ${formatMoney(vigente.importeCuota)} (vence el día ${vigente.diaVencimientoCuota ?? 10})`
                  : null,
              },
              { label: 'Total por alumno (sin beca)', value: formatMoney(arancelTotal(vigente)) },
            ]}
          />
        ) : (
          <Alert severity="warning">
            Ni la edición ni su propuesta tienen arancel: la edición no se puede abrir hasta cargar uno.
          </Alert>
        )}
      </SectionCard>
      {(data.propio || editing || (editable && !data.propio)) && (
        <SectionCard
          title="Arancel propio de la edición"
          description="Si lo definís, reemplaza al de la propuesta solo para esta edición."
          actions={
            editable && !data.propio && !editing ? (
              <Button size="small" variant="outlined" onClick={() => setEditing(true)}>
                Definir arancel propio
              </Button>
            ) : undefined
          }
        >
          {data.propio || editing ? (
            <ArancelForm
              key={data.propio ? JSON.stringify(data.propio) : 'nuevo'}
              arancel={data.propio ?? vigente}
              defaultName={`Arancel ${edicion.nombre}`}
              canEdit={editable}
              pending={save.isPending}
              error={save.error}
              onSubmit={(input) =>
                save.mutate(input, {
                  onSuccess: () => {
                    setEditing(false);
                    notify.success('Arancel de la edición guardado.');
                  },
                })
              }
            />
          ) : (
            <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
              No tiene arancel propio: se usa el de la propuesta.
            </Typography>
          )}
        </SectionCard>
      )}
    </Stack>
  );
}

/** Inscriptos (sin lista de espera) o la lista de espera ordenada de la edición. */
export function InscriptosTab({
  edicionId,
  espera,
  sinLimite = false,
}: {
  edicionId: number;
  espera: boolean;
  /** Edición sin cupo máximo: nunca genera lista de espera. */
  sinLimite?: boolean;
}) {
  const { data } = useSuspenseQuery(inscripcionesQueryOptions({ edicionId }));
  const [openId, setOpenId] = useState<number | null>(null);
  const rows = espera
    ? data.filter((item) => item.estado === 'LISTA_ESPERA').sort((a, b) => (a.ordenEspera ?? 0) - (b.ordenEspera ?? 0))
    : data.filter((item) => item.estado !== 'LISTA_ESPERA');

  return (
    <>
      <SectionCard
        title={espera ? `Lista de espera (${rows.length})` : `Inscriptos (${rows.length})`}
        description={
          espera
            ? sinLimite
              ? 'La edición no tiene límite de lugares (Sin límite): no genera lista de espera.'
              : 'En orden de llegada: al liberarse un lugar pasa el primero de la lista.'
            : undefined
        }
      >
        <InscripcionesTable
          inscripciones={rows}
          onOpen={setOpenId}
          hideEdicion
          showOrden={espera}
          fit="content"
          searchPlaceholder="Buscar alumno o DNI…"
          emptyMessage={espera ? 'No hay alumnos en lista de espera.' : 'La edición todavía no tiene inscriptos.'}
        />
      </SectionCard>
      <InscripcionDrawer inscripcionId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
