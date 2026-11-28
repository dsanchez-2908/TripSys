import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Eye, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SolicitudBeca } from '../../api/becas';
import type { SolicitudBecaEstado } from '../../api/inscripciones';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { formatDate, formatDateTime } from '../../lib/format';
import { textOrUndefined, withoutEmpty } from '../../lib/search-filters';
import { useDebounced } from '../../lib/useDebounced';
import { SolicitudBecaEstadoChip, SOLICITUD_BECA_LABELS } from '../status/StatusChips';
import { descuentoLabel } from './becas.format';
import { solicitudesBecaQueryOptions } from './becas.queries';
import { SolicitudBecaDrawer } from './SolicitudBecaDrawer';

type BecaTab = SolicitudBecaEstado | 'TODAS';

const TABS: { value: BecaTab; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'APROBADA', label: 'Aprobadas' },
  { value: 'RECHAZADA', label: 'Rechazadas' },
  { value: 'CANCELADA', label: 'Canceladas' },
  { value: 'TODAS', label: 'Todas' },
];

/** Solicitudes de beca de los alumnos: Administración y Supervisión las evalúan. */
export function SolicitudesBecaPage() {
  const [tab, setTab] = useState<BecaTab>('PENDIENTE');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [openId, setOpenId] = useState<number | null>(null);

  const filter = useMemo(
    () =>
      withoutEmpty({
        estado: tab === 'TODAS' ? undefined : tab,
        search: textOrUndefined(debouncedSearch),
      }),
    [tab, debouncedSearch],
  );
  const { data, isFetching, error } = useQuery(solicitudesBecaQueryOptions(filter));

  if (error) throw error;

  const columns: GridColDef<SolicitudBeca>[] = [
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
    {
      field: 'propuesta',
      headerName: 'Propuesta · Edición',
      flex: 1.4,
      minWidth: 240,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    {
      field: 'createdAt',
      headerName: 'Solicitada',
      width: 120,
      valueGetter: (value: string) => formatDate(value),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 170,
      valueGetter: (_value, row) => SOLICITUD_BECA_LABELS[row.estado],
      renderCell: ({ row }) => <SolicitudBecaEstadoChip estado={row.estado} />,
    },
    {
      field: 'descuento',
      headerName: 'Descuento',
      width: 120,
      valueGetter: (_value, row) => descuentoLabel(row) ?? '—',
    },
    {
      field: 'evaluadaAt',
      headerName: 'Evaluada',
      width: 150,
      valueGetter: (_value, row) => (row.evaluadaAt ? formatDateTime(row.evaluadaAt) : '—'),
    },
  ];

  const rowActions = (solicitud: SolicitudBeca): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => setOpenId(solicitud.id) },
  ];

  return (
    <>
      <Stack sx={{ flex: 1, minHeight: 0 }}>
        <Tabs
          value={tab}
          onChange={(_event, value: BecaTab) => setTab(value)}
          aria-label="Estado de las solicitudes de beca"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mb: 2, flexShrink: 0 }}
        >
          {TABS.map((item) => (
            <Tab key={item.value} value={item.value} label={item.label} />
          ))}
        </Tabs>
        <DataTable
          density="standard"
          rowHeight={52}
          rows={data ?? []}
          columns={columns}
          rowActions={rowActions}
          loading={isFetching}
          onRowClick={({ row }) => setOpenId(row.id)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          emptyMessage={
            tab === 'PENDIENTE' ? 'No hay solicitudes de beca por evaluar.' : 'No hay solicitudes en esta vista.'
          }
          toolbarExtra={
            <TextField
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por alumno, DNI, propuesta o edición…"
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar solicitudes de beca' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ ml: 1, mr: 0 }}>
                      <Search size={16} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ width: { xs: '100%', sm: 360 } }}
            />
          }
        />
      </Stack>
      <SolicitudBecaDrawer solicitudId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
