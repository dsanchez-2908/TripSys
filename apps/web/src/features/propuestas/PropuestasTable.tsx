import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useNavigate } from '@tanstack/react-router';
import { Eye, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Role } from '../../api/me';
import type { Propuesta } from '../../api/propuestas';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { FilterSelect } from '../../components/FilterSelect';
import { StateChip } from '../../components/StateChip';
import { detailTo } from '../session/backoffice';
import { ActivoChip } from '../status/StatusChips';
import { PropuestaFormDialog } from './PropuestaFormDialog';
import { canManagePropuestas } from './propuestas.rules';

export function PropuestasTable({ propuestas, role }: { propuestas: Propuesta[]; role: Role }) {
  const navigate = useNavigate();
  const [activa, setActiva] = useState('');
  const [tipo, setTipo] = useState('');
  const rows = useMemo(
    () =>
      propuestas.filter(
        (item) =>
          (activa === '' || item.activa === (activa === 'true')) && (tipo === '' || item.tipo === tipo),
      ),
    [propuestas, activa, tipo],
  );
  const tipos = [...new Set(propuestas.map((item) => item.tipo))].map((value) => ({ value, label: value }));

  const open = (id: number) => void navigate({ to: detailTo(role, 'propuestas'), params: { id } });

  const columns: GridColDef<Propuesta>[] = [
    { field: 'codigo', headerName: 'Código', width: 110 },
    { field: 'nombre', headerName: 'Propuesta', flex: 1.5, minWidth: 220 },
    { field: 'tipo', headerName: 'Tipo', width: 140 },
    { field: 'modalidad', headerName: 'Modalidad', width: 130 },
    { field: 'duracion', headerName: 'Duración', width: 130 },
    {
      field: 'modoInscripcion',
      headerName: 'Inscripción',
      width: 130,
      renderCell: ({ row }) => (
        <StateChip
          tone={row.modoInscripcion === 'FLEXIBLE' ? 'info' : 'neutral'}
          label={row.modoInscripcion === 'FLEXIBLE' ? 'Flexible' : 'Cerrada'}
        />
      ),
      valueGetter: (_value, row) => (row.modoInscripcion === 'FLEXIBLE' ? 'Flexible' : 'Cerrada'),
    },
    {
      field: 'cantidadComponentes',
      headerName: 'Componentes',
      width: 120,
      align: 'right',
      headerAlign: 'right',
    },
    {
      field: 'activa',
      headerName: 'Estado',
      width: 110,
      renderCell: ({ row }) => <ActivoChip activo={row.activa} />,
      valueGetter: (_value, row) => (row.activa ? 'Activa' : 'Inactiva'),
    },
  ];

  const rowActions = (propuesta: Propuesta): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => open(propuesta.id) },
    ...(canManagePropuestas(role)
      ? [{ label: 'Editar', icon: Pencil, onSelect: () => void PropuestaFormDialog.call({ propuesta }) }]
      : []),
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowActions={rowActions}
      onRowClick={({ row }) => open(row.id)}
      sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      searchPlaceholder="Buscar por código o nombre…"
      emptyMessage="No hay propuestas para mostrar."
      toolbarExtra={
        <Stack direction="row" spacing={1}>
          <FilterSelect label="Tipo" value={tipo} onChange={setTipo} options={tipos} />
          <FilterSelect
            label="Estado"
            value={activa}
            onChange={setActiva}
            options={[
              { value: 'true', label: 'Activas' },
              { value: 'false', label: 'Inactivas' },
            ]}
          />
        </Stack>
      }
    />
  );
}
