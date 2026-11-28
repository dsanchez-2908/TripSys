import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { Inscripcion } from '../../api/inscripciones';
import { DataTable } from '../../components/data-table/DataTable';
import { SectionCard } from '../../components/SectionCard';
import { formatDate } from '../../lib/format';
import { InscripcionEstadoChip, SOLICITUD_BECA_LABELS, SolicitudBecaEstadoChip } from '../status/StatusChips';
import { trayectoriaQueryOptions } from './alumnos.queries';

const columns: GridColDef<Inscripcion>[] = [
  { field: 'propuesta', headerName: 'Propuesta', flex: 1.3, minWidth: 200 },
  { field: 'edicion', headerName: 'Edición', flex: 1, minWidth: 160 },
  { field: 'tipo', headerName: 'Tipo', width: 130 },
  {
    field: 'edicionInicio',
    headerName: 'Período',
    width: 190,
    valueGetter: (_value, row) => `${formatDate(row.edicionInicio)} – ${formatDate(row.edicionFin)}`,
  },
  {
    field: 'estado',
    headerName: 'Estado',
    width: 170,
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

function TrayectoriaGrid({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: Inscripcion[];
  empty: string;
}) {
  return (
    <SectionCard title={`${title} (${rows.length})`}>
      <DataTable rows={rows} columns={columns} fit="content" emptyMessage={empty} hideFooter={rows.length <= 10} />
    </SectionCard>
  );
}

/** Datos académicos del legajo: una única trayectoria, agrupada por situación de la inscripción. */
export function AcademicTab({ alumnoId }: { alumnoId: number }) {
  const { data } = useSuspenseQuery(trayectoriaQueryOptions(alumnoId));

  return (
    <Stack spacing={3}>
      <TrayectoriaGrid title="Activas" rows={data.activas} empty="No tiene propuestas activas." />
      <TrayectoriaGrid title="Finalizadas" rows={data.finalizadas} empty="Todavía no finalizó propuestas." />
      <TrayectoriaGrid title="Incompletas" rows={data.incompletas} empty="No tiene propuestas incompletas." />
      <TrayectoriaGrid title="En espera" rows={data.enEspera} empty="No está en listas de espera." />
      <TrayectoriaGrid title="Canceladas" rows={data.canceladas} empty="No tiene inscripciones canceladas." />
    </Stack>
  );
}
