import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Pencil, Plus, ToggleLeft, ToggleRight } from 'lucide-react';
import { updateComponente, type Componente, type Propuesta } from '../../api/propuestas';
import { notify } from '../../components/AppSnackbar';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { invalidateBusinessData } from '../../lib/invalidate';
import { ActivoChip } from '../status/StatusChips';
import { ComponenteDialog } from './ComponenteDialog';
import { componentesQueryOptions, useUpdateComponente } from './propuestas.queries';
import { componentesAreSelectable } from './propuestas.rules';

/** Reasigna `orden` secuencial (0..n-1) tras mover un componente. */
function useReorder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ordered: Componente[]) => {
      const changes = ordered.flatMap((item, index) => (item.orden === index ? [] : [{ id: item.id, orden: index }]));
      await Promise.all(changes.map((change) => updateComponente(change.id, { orden: change.orden })));
    },
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function ComponentesTab({ propuesta, canEdit }: { propuesta: Propuesta; canEdit: boolean }) {
  const { data } = useSuspenseQuery(componentesQueryOptions(propuesta.id));
  const update = useUpdateComponente();
  const reorder = useReorder();
  const ordered = [...data].sort((a, b) => a.orden - b.orden || a.id - b.id);
  const selectable = componentesAreSelectable(propuesta.modoInscripcion);

  const move = (index: number, delta: -1 | 1) => {
    const next = [...ordered];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    reorder.mutate(next, { onError: (error) => notify.error(error.message) });
  };

  const columns: GridColDef<Componente>[] = [
    { field: 'orden', headerName: 'Orden', width: 80 },
    { field: 'nombre', headerName: 'Componente', flex: 1, minWidth: 200 },
    {
      field: 'descripcion',
      headerName: 'Descripción',
      flex: 1.2,
      minWidth: 220,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'obligatorio',
      headerName: 'Tipo',
      width: 130,
      renderCell: ({ row }) => (
        <StateChip tone={row.obligatorio ? 'info' : 'neutral'} label={row.obligatorio ? 'Obligatorio' : 'Opcional'} />
      ),
      valueGetter: (_value, row) => (row.obligatorio ? 'Obligatorio' : 'Opcional'),
    },
    {
      field: 'activo',
      headerName: 'Estado',
      width: 110,
      renderCell: ({ row }) => <ActivoChip activo={row.activo} />,
      valueGetter: (_value, row) => (row.activo ? 'Activo' : 'Inactivo'),
    },
  ];

  const rowActions = canEdit
    ? (row: Componente): RowAction[] => {
        const index = ordered.findIndex((item) => item.id === row.id);
        return [
          {
            label: 'Editar',
            icon: Pencil,
            onSelect: () =>
              ComponenteDialog.call({ propuestaId: propuesta.id, componente: row, nextOrden: ordered.length }),
          },
          { label: 'Subir', icon: ArrowUp, disabled: index <= 0, onSelect: () => move(index, -1) },
          { label: 'Bajar', icon: ArrowDown, disabled: index >= ordered.length - 1, onSelect: () => move(index, 1) },
          {
            label: row.activo ? 'Desactivar' : 'Activar',
            icon: row.activo ? ToggleLeft : ToggleRight,
            onSelect: () =>
              update.mutate(
                { id: row.id, input: { activo: !row.activo } },
                { onError: (error) => notify.error(error.message) },
              ),
          },
        ];
      }
    : undefined;

  return (
    <>
      <SectionCard
        title="Componentes"
        actions={
          canEdit && (
            <Button
              size="small"
              variant="contained"
              startIcon={<Plus size={14} />}
              onClick={() => ComponenteDialog.call({ propuestaId: propuesta.id, nextOrden: ordered.length })}
            >
              Nuevo componente
            </Button>
          )
        }
      >
        <Stack spacing={2}>
          {!selectable && (
            <Alert severity="info">
              Esta propuesta es <strong>cerrada</strong>: el alumno cursa todo junto, así que los
              componentes son solo informativos. Se eligen por separado en las propuestas flexibles.
            </Alert>
          )}
          <DataTable
            rows={ordered}
            columns={columns}
            rowActions={rowActions}
            fit="content"
            hideFooter
            emptyMessage="La propuesta no tiene componentes."
          />
        </Stack>
      </SectionCard>
      <ComponenteDialog />
    </>
  );
}
