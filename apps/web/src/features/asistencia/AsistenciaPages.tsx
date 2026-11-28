import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Eye, ClipboardX } from 'lucide-react';
import { PageActions } from '../../components/layout/PageActions';
import { asistenciaPendienteTo } from './asistencia.rules';
import { type AsistenciaResumenEdicion, getAsistenciaResumen } from '../../api/asistencia';
import { DataTable } from '../../components/data-table/DataTable';
import { LinkButton } from '../../components/LinkButton';
import { StateChip } from '../../components/StateChip';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { EdicionAsistenciaPanel } from './EdicionAsistenciaPanel';
import { ClasesAsistenciaPanel } from './ClasesAsistenciaPanel';

export const asistenciaResumenQueryOptions = queryOptions({
  queryKey: ['asistencia', 'resumen'],
  queryFn: getAsistenciaResumen,
});

const columns: GridColDef<AsistenciaResumenEdicion>[] = [
  { field: 'propuesta', headerName: 'Propuesta', flex: 1.2, minWidth: 200 },
  { field: 'edicion', headerName: 'Edición', flex: 1, minWidth: 170 },
  { field: 'alumnos', headerName: 'Alumnos', width: 100, align: 'right', headerAlign: 'right' },
  { field: 'clasesDictadas', headerName: 'Clases dictadas', width: 140, align: 'right', headerAlign: 'right' },
  { field: 'faltas', headerName: 'Faltas', width: 90, align: 'right', headerAlign: 'right' },
  {
    field: 'porcentajeAsistencia',
    headerName: 'Asistencia promedio',
    width: 170,
    renderCell: ({ row }) => {
      const value = row.porcentajeAsistencia;
      const tone = value === null ? 'neutral' : value >= 75 ? 'success' : value >= 50 ? 'warning' : 'error';
      return <StateChip tone={tone} label={value === null ? 'Sin clases' : `${Math.round(value)} %`} />;
    },
    valueGetter: (value: number | null) => value ?? -1,
  },
];

/** Resumen general de asistencia por edición (Supervisión y Administración, solo lectura). */
export function AsistenciaResumenPage() {
  const { role } = useMe();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(asistenciaResumenQueryOptions);
  const open = (id: number) => void navigate({ to: detailTo(role, 'asistencia'), params: { id } });

  return (
    <Stack sx={{ flex: 1, minHeight: 0 }}>
      <PageActions>
        <LinkButton to={asistenciaPendienteTo(role)} variant="outlined" startIcon={<ClipboardX size={16} />}>
          Control de carga
        </LinkButton>
      </PageActions>
      <DataTable
        rows={data.map((item) => ({ ...item, id: item.edicionId }))}
        columns={columns}
        rowActions={(row) => [{ label: 'Ver asistencia por alumno', icon: Eye, onSelect: () => open(row.edicionId) }]}
        onRowClick={({ row }) => open(row.edicionId)}
        sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
        searchPlaceholder="Buscar propuesta o edición…"
        emptyMessage="No hay ediciones abiertas o en curso."
      />
    </Stack>
  );
}

/** Resumen de asistencia por alumno de una edición. */
export function AsistenciaEdicionPage({ edicionId }: { edicionId: number }) {
  const { role } = useMe();
  return (
    <Stack spacing={2}>
      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        Resumen por alumno y estado de carga de cada clase. La asistencia la cargan los profesores;
        desde acá podés abrir una clase para verla y corregirla.
      </Typography>
      <ClasesAsistenciaPanel edicionId={edicionId} />
      <EdicionAsistenciaPanel edicionId={edicionId} />
      <div>
        <LinkButton to={detailTo(role, 'ediciones')} params={{ id: edicionId }} variant="outlined">
          Ver la edición
        </LinkButton>
      </div>
    </Stack>
  );
}
