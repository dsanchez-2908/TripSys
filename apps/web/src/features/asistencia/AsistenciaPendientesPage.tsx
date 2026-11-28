import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ClipboardPen, ClipboardX, Eye, Presentation } from 'lucide-react';
import { useState } from 'react';
import type { ClasePendiente, AsistenciaPendientes } from '../../api/asistencia';
import { DataTable } from '../../components/data-table/DataTable';
import { DetailDrawer } from '../../components/DetailDrawer';
import { StatCard } from '../../components/StatCard';
import { formatDate } from '../../lib/format';
import { formatHours } from '../../lib/schedule';
import { useMe } from '../session/session.queries';
import { asistenciaPendientesQueryOptions } from './asistencia.queries';
import { claseAsistenciaTo } from './asistencia.rules';

type ProfesorRow = AsistenciaPendientes['profesores'][number] & { id: number };

/** Control de carga: profesores con clases ya dictadas que todavía no tienen asistencia registrada. */
export function AsistenciaPendientesPage() {
  const { role } = useMe();
  const navigate = useNavigate();
  const { data, isFetching, error } = useQuery(asistenciaPendientesQueryOptions);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (error) throw error;

  const profesores = data?.profesores ?? [];
  const rows: ProfesorRow[] = profesores.map((item) => ({ ...item, id: item.profesorId }));
  const selected = profesores.find((item) => item.profesorId === selectedId) ?? null;

  const openClase = (claseId: number) =>
    void navigate({ to: claseAsistenciaTo(role), params: { id: claseId } });

  const columns: GridColDef<ProfesorRow>[] = [
    { field: 'profesor', headerName: 'Profesor', flex: 1.4, minWidth: 220 },
    {
      field: 'pendientes',
      headerName: 'Fechas pendientes',
      width: 170,
      align: 'right',
      headerAlign: 'right',
    },
    {
      field: 'desde',
      headerName: 'Pendiente desde',
      width: 160,
      valueGetter: (value: string) => formatDate(value),
    },
  ];

  const claseColumns: GridColDef<ClasePendiente & { id: number }>[] = [
    {
      field: 'edicion',
      headerName: 'Propuesta · Edición',
      flex: 1.4,
      minWidth: 230,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    { field: 'numero', headerName: 'Clase', width: 70, align: 'right', headerAlign: 'right' },
    { field: 'fecha', headerName: 'Fecha', width: 110, valueGetter: (value: string) => formatDate(value) },
    {
      field: 'horario',
      headerName: 'Horario',
      width: 130,
      valueGetter: (_value, row) => formatHours(row.horaInicio, row.horaFin),
    },
    { field: 'esperados', headerName: 'Alumnos', width: 90, align: 'right', headerAlign: 'right' },
  ];

  return (
    <>
      <Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <Alert severity="info">
          Clases ya dictadas (de propuestas que requieren asistencia) en las que el profesor todavía no
          registró a ningún alumno. Desde acá podés abrir la clase y cargar o corregir la asistencia.
        </Alert>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' } }}>
          <StatCard
            label="Clases sin cargar"
            value={data?.totalClases ?? '—'}
            icon={ClipboardX}
            caption="Con fecha anterior a hoy"
          />
          <StatCard
            label="Profesores con pendientes"
            value={data ? profesores.length : '—'}
            icon={Presentation}
          />
        </Box>
        <DataTable
          rows={rows}
          columns={columns}
          loading={isFetching}
          rowActions={(row) => [
            { label: 'Ver clases pendientes', icon: Eye, onSelect: () => setSelectedId(row.profesorId) },
          ]}
          onRowClick={({ row }) => setSelectedId(row.profesorId)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          searchPlaceholder="Buscar profesor…"
          emptyMessage="No hay asistencia pendiente de carga. ¡Todo al día!"
        />
      </Stack>
      <DetailDrawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title={selected?.profesor ?? 'Clases pendientes'}
        subtitle={
          selected
            ? `${selected.pendientes} ${selected.pendientes === 1 ? 'fecha pendiente' : 'fechas pendientes'} · desde ${formatDate(selected.desde)}`
            : undefined
        }
        width={760}
      >
        {selected && (
          <Stack spacing={2}>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
              Abrí la clase para cargar o corregir la asistencia.
            </Typography>
            <DataTable
              density="standard"
              rowHeight={48}
              rows={selected.clases.map((clase) => ({ ...clase, id: clase.claseId }))}
              columns={[
                ...claseColumns,
                {
                  field: '__abrir',
                  headerName: '',
                  width: 120,
                  sortable: false,
                  renderCell: ({ row }) => (
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<ClipboardPen size={14} />}
                      onClick={() => openClase(row.claseId)}
                    >
                      Abrir
                    </Button>
                  ),
                },
              ]}
              fit="content"
              hideFooter={selected.clases.length <= 10}
              emptyMessage="Sin clases pendientes."
            />
          </Stack>
        )}
      </DetailDrawer>
    </>
  );
}
