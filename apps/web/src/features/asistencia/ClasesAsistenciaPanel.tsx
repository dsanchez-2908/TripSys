import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ClipboardPen } from 'lucide-react';
import type { ClaseAsistenciaItem } from '../../api/asistencia';
import { DataTable } from '../../components/data-table/DataTable';
import { SectionCard } from '../../components/SectionCard';
import { formatDate } from '../../lib/format';
import { formatHours } from '../../lib/schedule';
import { ClaseVirtualLinks } from '../ediciones/ClaseVirtualLinks';
import { useMe } from '../session/session.queries';
import { ClaseAsistenciaChip } from '../status/StatusChips';
import { clasesAsistenciaQueryOptions } from './asistencia.queries';
import { claseAsistenciaTo } from './asistencia.rules';

type Row = ClaseAsistenciaItem & { id: number };

/** Clases de una edición con su estado de asistencia; desde acá se ve y se corrige cada roster. */
export function ClasesAsistenciaPanel({ edicionId }: { edicionId: number }) {
  const { role } = useMe();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery(clasesAsistenciaQueryOptions(edicionId));

  const rows: Row[] = [...data]
    .sort(
      (a, b) =>
        a.clase.fecha.localeCompare(b.clase.fecha) || a.clase.horaInicio.localeCompare(b.clase.horaInicio),
    )
    .map((item) => ({ ...item, id: item.clase.claseId }));

  const open = (claseId: number) => void navigate({ to: claseAsistenciaTo(role), params: { id: claseId } });

  const columns: GridColDef<Row>[] = [
    { field: 'numero', headerName: 'N°', width: 70, valueGetter: (_value, row) => row.clase.numero },
    { field: 'fecha', headerName: 'Fecha', width: 110, valueGetter: (_value, row) => formatDate(row.clase.fecha) },
    {
      field: 'horario',
      headerName: 'Horario',
      width: 130,
      valueGetter: (_value, row) => formatHours(row.clase.horaInicio, row.clase.horaFin),
    },
    { field: 'profesor', headerName: 'Docente', flex: 1, minWidth: 170, valueGetter: (_value, row) => row.clase.profesor },
    {
      field: 'registrados',
      headerName: 'Registrados',
      width: 120,
      align: 'right',
      headerAlign: 'right',
      valueGetter: (_value, row) => `${row.registrados} / ${row.esperados}`,
    },
    {
      field: 'estado',
      headerName: 'Asistencia',
      width: 140,
      renderCell: ({ row }) => <ClaseAsistenciaChip estado={row.estado} />,
    },
    {
      field: 'virtual',
      headerName: 'Virtual',
      width: 280,
      sortable: false,
      valueGetter: (_value, row) => (row.clase.esVirtual ? 'Virtual' : '—'),
      renderCell: ({ row }) => (
        <ClaseVirtualLinks
          esVirtual={row.clase.esVirtual}
          linkProfesor={row.clase.linkProfesor}
          linkAlumnos={row.clase.linkAlumnos}
        />
      ),
    },
  ];

  return (
    <SectionCard
      title={`Clases y asistencia (${rows.length})`}
      description="Abrí una clase para ver la asistencia cargada y corregirla."
    >
      <Stack>
        <DataTable
          density="standard"
          rowHeight={56}
          rows={rows}
          columns={columns}
          fit="content"
          rowActions={(row) =>
            row.estado === 'NO_REQUERIDA' || row.estado === 'FUTURA'
              ? []
              : [
                  {
                    label: 'Ver / corregir asistencia',
                    icon: ClipboardPen,
                    onSelect: () => open(row.clase.claseId),
                  },
                ]
          }
          onRowClick={({ row }) => {
            if (row.estado !== 'NO_REQUERIDA' && row.estado !== 'FUTURA') open(row.clase.claseId);
          }}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          searchPlaceholder="Buscar clase o docente…"
          emptyMessage="La edición todavía no tiene clases cargadas."
        />
      </Stack>
    </SectionCard>
  );
}
