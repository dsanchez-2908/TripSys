import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { AsistenciaAlumnoRegistro } from '../../api/alumnos';
import { DataTable } from '../../components/data-table/DataTable';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { asistenciasDeAlumnoQueryOptions } from './alumnos.queries';

const columns: GridColDef<AsistenciaAlumnoRegistro>[] = [
  {
    field: 'fecha',
    headerName: 'Fecha',
    width: 120,
    valueGetter: (value: string) => formatDate(value),
  },
  {
    field: 'edicion',
    headerName: 'Edición',
    flex: 1.3,
    minWidth: 220,
    valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
  },
  { field: 'numero', headerName: 'Clase', width: 80 },
  { field: 'tema', headerName: 'Tema', flex: 1, minWidth: 160, valueGetter: (value: string | null) => value ?? '—' },
  {
    field: 'estado',
    headerName: 'Estado',
    width: 150,
    renderCell: ({ row }) => (
      <StateChip tone={row.cuentaFalta ? 'error' : 'success'} label={row.estado} />
    ),
  },
  {
    field: 'observacion',
    headerName: 'Observación',
    flex: 1,
    minWidth: 160,
    valueGetter: (value: string | null) => value ?? '—',
  },
];

/** Faltas por edición y detalle de cada clase con su estado de asistencia. */
export function AsistenciasTab({ alumnoId }: { alumnoId: number }) {
  const { data } = useSuspenseQuery(asistenciasDeAlumnoQueryOptions(alumnoId));

  return (
    <Stack spacing={3}>
      <SectionCard
        title="Faltas por edición"
        description={`Faltas totales: ${data.faltasTotales}. Las ausencias justificadas no cuentan como falta.`}
      >
        {data.porEdicion.length === 0 ? (
          <Box sx={{ color: 'text.secondary', fontSize: 14 }}>No hay asistencias registradas.</Box>
        ) : (
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {data.porEdicion.map((item) => (
              <StateChip
                key={item.edicionId}
                tone={item.faltas > 0 ? 'warning' : 'success'}
                label={`${item.edicion}: ${item.faltas} ${item.faltas === 1 ? 'falta' : 'faltas'}`}
              />
            ))}
          </Stack>
        )}
      </SectionCard>
      <SectionCard title="Detalle de clases">
        <DataTable
          rows={data.registros.map((registro) => ({ ...registro, id: registro.claseId }))}
          columns={columns}
          fit="content"
          emptyMessage="No hay asistencias registradas."
        />
      </SectionCard>
    </Stack>
  );
}
