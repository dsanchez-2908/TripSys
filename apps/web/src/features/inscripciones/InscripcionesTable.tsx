import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { Eye } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Inscripcion } from '../../api/inscripciones';
import { DataTable, type DataTableFit } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { formatDate } from '../../lib/format';
import { InscripcionEstadoChip, SOLICITUD_BECA_LABELS, SolicitudBecaEstadoChip } from '../status/StatusChips';

type InscripcionesTableProps = {
  inscripciones: Inscripcion[];
  onOpen: (id: number) => void;
  loading?: boolean;
  /** Oculta propuesta y edición cuando el listado ya es de una sola edición. */
  hideEdicion?: boolean;
  showOrden?: boolean;
  fit?: DataTableFit;
  extraToolbar?: ReactNode;
  searchPlaceholder?: string;
  emptyMessage?: string;
};

export function InscripcionesTable({
  inscripciones,
  onOpen,
  loading,
  hideEdicion = false,
  showOrden = false,
  fit = 'fill',
  extraToolbar,
  searchPlaceholder = 'Buscar por alumno, DNI, propuesta…',
  emptyMessage = 'No hay inscripciones para mostrar.',
}: InscripcionesTableProps) {
  const columns: GridColDef<Inscripcion>[] = [
    ...(showOrden
      ? [{ field: 'ordenEspera', headerName: 'Orden', width: 90, valueGetter: (value: number | null) => value ?? '—' } as GridColDef<Inscripcion>]
      : []),
    {
      field: 'alumno',
      headerName: 'Alumno',
      flex: 1.2,
      minWidth: 200,
      valueGetter: (_value, row) => `${row.alumno} ${row.alumnoDni}`,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>
            {row.alumno}
          </Typography>
          <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.2 }}>
            DNI {row.alumnoDni}
          </Typography>
        </Box>
      ),
    },
    ...(hideEdicion
      ? []
      : [
          { field: 'propuesta', headerName: 'Propuesta', flex: 1.2, minWidth: 200 } as GridColDef<Inscripcion>,
          { field: 'edicion', headerName: 'Edición', flex: 1, minWidth: 160 } as GridColDef<Inscripcion>,
        ]),
    {
      field: 'inscripcionAt',
      headerName: 'Inscripción',
      width: 120,
      valueGetter: (value: string) => formatDate(value),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 180,
      renderCell: ({ row }) => <InscripcionEstadoChip estado={row.estado} />,
    },
    { field: 'beca', headerName: 'Beca', width: 150, valueGetter: (value: string | null) => value ?? '—' },
    {
      field: 'solicitudBeca',
      headerName: 'Solicitud de beca',
      width: 190,
      valueGetter: (_value, row) => (row.solicitudBeca ? SOLICITUD_BECA_LABELS[row.solicitudBeca.estado] : '—'),
      renderCell: ({ row }) =>
        row.solicitudBeca ? <SolicitudBecaEstadoChip estado={row.solicitudBeca.estado} /> : <span>—</span>,
    },
  ];

  const rowActions = (inscripcion: Inscripcion): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => onOpen(inscripcion.id) },
  ];

  return (
    <DataTable
      density="standard"
      rowHeight={52}
      rows={inscripciones}
      columns={columns}
      rowActions={rowActions}
      loading={loading}
      fit={fit}
      onRowClick={({ row }) => onOpen(row.id)}
      sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      searchPlaceholder={searchPlaceholder}
      toolbarExtra={extraToolbar}
      emptyMessage={emptyMessage}
    />
  );
}
