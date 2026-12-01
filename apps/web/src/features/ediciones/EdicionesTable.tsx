import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useNavigate } from '@tanstack/react-router';
import { Eye, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EDICION_ESTADOS, type Edicion } from '../../api/ediciones';
import type { Role } from '../../api/me';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { FilterSelect } from '../../components/FilterSelect';
import { disponiblesText, ocupacionText } from '../../lib/cupo';
import { formatDate } from '../../lib/format';
import { detailTo } from '../session/backoffice';
import { EDICION_LABELS, EdicionEstadoChip } from '../status/StatusChips';
import { EdicionFormDialog } from './EdicionFormDialog';
import { canManageEdiciones, edicionEditable } from './ediciones.rules';

type EdicionesTableProps = {
  ediciones: Edicion[];
  role: Role;
  /** Oculta la columna y el filtro de propuesta (listado dentro de una propuesta). */
  hidePropuesta?: boolean;
  fit?: 'fill' | 'content';
};

export function EdicionesTable({ ediciones, role, hidePropuesta = false, fit = 'fill' }: EdicionesTableProps) {
  const navigate = useNavigate();
  const [estado, setEstado] = useState('');
  const [propuesta, setPropuesta] = useState('');

  const rows = useMemo(
    () =>
      ediciones.filter(
        (edicion) =>
          (estado === '' || edicion.estado === estado) &&
          (propuesta === '' || String(edicion.propuestaId) === propuesta),
      ),
    [ediciones, estado, propuesta],
  );
  const propuestaOptions = useMemo(
    () =>
      [...new Map(ediciones.map((edicion) => [edicion.propuestaId, edicion.propuesta]))].map(
        ([value, label]) => ({ value: String(value), label }),
      ),
    [ediciones],
  );

  const open = (id: number) => void navigate({ to: detailTo(role, 'ediciones'), params: { id } });

  const columns: GridColDef<Edicion>[] = [
    ...(hidePropuesta
      ? []
      : [{ field: 'propuesta', headerName: 'Propuesta', flex: 1.2, minWidth: 200 } as GridColDef<Edicion>]),
    { field: 'nombre', headerName: 'Edición', flex: 1.2, minWidth: 180 },
    {
      field: 'inicio',
      headerName: 'Período',
      width: 190,
      valueGetter: (_value, row) => `${formatDate(row.inicio)} – ${formatDate(row.fin)}`,
    },
    { field: 'modalidad', headerName: 'Modalidad', width: 120 },
    {
      field: 'cupoMaximo',
      headerName: 'Cupo',
      width: 150,
      valueGetter: (_value, row) => ocupacionText(row.ocupados, row.cupoMaximo),
    },
    {
      field: 'disponibles',
      headerName: 'Libres',
      width: 100,
      align: 'right',
      headerAlign: 'right',
      valueGetter: (_value, row) => disponiblesText(row.disponibles),
    },
    { field: 'enEspera', headerName: 'En espera', width: 100, align: 'right', headerAlign: 'right' },
    {
      field: 'inscripcionHasta',
      headerName: 'Cierre inscripción',
      width: 150,
      valueGetter: (value: string) => formatDate(value),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 130,
      renderCell: ({ row }) => <EdicionEstadoChip estado={row.estado} />,
      valueGetter: (_value, row) => EDICION_LABELS[row.estado],
    },
  ];

  const rowActions = (edicion: Edicion): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => open(edicion.id) },
    ...(canManageEdiciones(role) && edicionEditable(edicion.estado)
      ? [{ label: 'Editar', icon: Pencil, onSelect: () => void EdicionFormDialog.call({ edicion }) }]
      : []),
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowActions={rowActions}
      fit={fit}
      onRowClick={({ row }) => open(row.id)}
      sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      searchPlaceholder="Buscar por propuesta o edición…"
      emptyMessage="No hay ediciones para mostrar."
      toolbarExtra={
        <Stack direction="row" spacing={1}>
          {!hidePropuesta && (
            <FilterSelect label="Propuesta" value={propuesta} onChange={setPropuesta} options={propuestaOptions} minWidth={200} />
          )}
          <FilterSelect
            label="Estado"
            value={estado}
            onChange={setEstado}
            options={EDICION_ESTADOS.map((value) => ({ value, label: EDICION_LABELS[value] }))}
          />
        </Stack>
      }
    />
  );
}
