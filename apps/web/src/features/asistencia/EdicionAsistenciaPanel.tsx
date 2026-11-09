import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { EdicionAsistenciaAlumno } from '../../api/asistencia';
import { DataTable } from '../../components/data-table/DataTable';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { edicionAsistenciaQueryOptions } from '../ediciones/ediciones.queries';

const percentage = (value: number | null) => (value === null ? '—' : `${Math.round(value)} %`);

const columns: GridColDef<EdicionAsistenciaAlumno>[] = [
  {
    field: 'alumno',
    headerName: 'Alumno',
    flex: 1.2,
    minWidth: 200,
    valueGetter: (_value, row) => `${row.alumno} ${row.dni}`,
    renderCell: ({ row }) => (
      <Stack sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>
          {row.alumno}
        </Typography>
        <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.2 }}>
          DNI {row.dni}
        </Typography>
      </Stack>
    ),
  },
  { field: 'clasesDictadas', headerName: 'Clases dictadas', width: 140, align: 'right', headerAlign: 'right' },
  { field: 'registradas', headerName: 'Registradas', width: 120, align: 'right', headerAlign: 'right' },
  { field: 'faltas', headerName: 'Faltas', width: 90, align: 'right', headerAlign: 'right' },
  {
    field: 'porcentajeAsistencia',
    headerName: 'Asistencia',
    width: 130,
    renderCell: ({ row }) => {
      const value = row.porcentajeAsistencia;
      const tone = value === null ? 'neutral' : value >= 75 ? 'success' : value >= 50 ? 'warning' : 'error';
      return <StateChip tone={tone} label={percentage(value)} />;
    },
    valueGetter: (value: number | null) => value ?? -1,
  },
];

/** Resumen de asistencia por alumno de una edición (solo lectura). */
export function EdicionAsistenciaPanel({ edicionId }: { edicionId: number }) {
  const { data } = useSuspenseQuery(edicionAsistenciaQueryOptions(edicionId));

  return (
    <SectionCard
      title={`Asistencia por alumno · ${data.clasesDictadas} ${data.clasesDictadas === 1 ? 'clase dictada' : 'clases dictadas'}`}
      description="Las ausencias justificadas no cuentan como falta."
    >
      <DataTable
      density="standard"
      rowHeight={52}
        rows={data.alumnos.map((alumno) => ({ ...alumno, id: alumno.inscripcionId }))}
        columns={columns}
        fit="content"
        searchPlaceholder="Buscar alumno o DNI…"
        emptyMessage="No hay alumnos inscriptos en la edición."
      />
    </SectionCard>
  );
}
