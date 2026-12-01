import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Ban, Eye, MessageSquareReply, Pencil, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Consulta, ConsultaEstado } from '../../api/consultas';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { formatDate } from '../../lib/format';
import { textOrUndefined, withoutEmpty } from '../../lib/search-filters';
import { useDebounced } from '../../lib/useDebounced';
import { useMe } from '../session/session.queries';
import { CONSULTA_LABELS, ConsultaEstadoChip } from '../status/StatusChips';
import { ConsultaDrawer } from './ConsultaDrawer';
import { consultasQueryOptions, useDescartarConsulta } from './consultas.queries';
import { canManageConsultas, puedeDescartar, puedeResponder, truncate } from './consultas.rules';
import { ResponderConsultaDialog } from './ResponderConsultaDialog';

type ConsultaTab = ConsultaEstado | 'TODAS';

const TABS: { value: ConsultaTab; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendientes' },
  { value: 'RESPONDIDA', label: 'Respondidas' },
  { value: 'DESCARTADA', label: 'Descartadas' },
  { value: 'TODAS', label: 'Todas' },
];

/** Consultas de los alumnos sobre las propuestas: Administración y Supervisión las responden o descartan. */
export function ConsultasPage() {
  const { role } = useMe();
  const canManage = canManageConsultas(role);
  const [tab, setTab] = useState<ConsultaTab>('PENDIENTE');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [openId, setOpenId] = useState<number | null>(null);
  const descartar = useDescartarConsulta();

  const filter = useMemo(
    () =>
      withoutEmpty({
        estado: tab === 'TODAS' ? undefined : tab,
        search: textOrUndefined(debouncedSearch),
      }),
    [tab, debouncedSearch],
  );
  const { data, isFetching, error } = useQuery(consultasQueryOptions(filter));

  if (error) throw error;

  const onDescartar = async (consulta: Consulta) => {
    const confirmed = await ConfirmDialog.call({
      title: 'Descartar consulta',
      message: `Se descarta la consulta de ${consulta.alumno}: deja de verse para los demás alumnos y no se puede responder.`,
      confirmLabel: 'Descartar',
      destructive: true,
    });
    if (!confirmed) return;
    descartar.mutate(consulta.id, {
      onSuccess: () => notify.success('Consulta descartada.'),
      onError: (mutationError) => notify.error(mutationError.message),
    });
  };

  const columns: GridColDef<Consulta>[] = [
    {
      field: 'alumno',
      headerName: 'Alumno',
      flex: 1,
      minWidth: 190,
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
      flex: 1.2,
      minWidth: 220,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    {
      field: 'pregunta',
      headerName: 'Pregunta',
      flex: 1.8,
      minWidth: 280,
      valueGetter: (value: string) => truncate(value),
    },
    {
      field: 'createdAt',
      headerName: 'Fecha',
      width: 110,
      valueGetter: (value: string) => formatDate(value),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 140,
      valueGetter: (_value, row) => CONSULTA_LABELS[row.estado],
      renderCell: ({ row }) => <ConsultaEstadoChip estado={row.estado} />,
    },
  ];

  const rowActions = (consulta: Consulta): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => setOpenId(consulta.id) },
    ...(canManage && puedeResponder(consulta)
      ? [
          {
            label: consulta.estado === 'RESPONDIDA' ? 'Editar respuesta' : 'Responder',
            icon: consulta.estado === 'RESPONDIDA' ? Pencil : MessageSquareReply,
            onSelect: () => void ResponderConsultaDialog.call({ consulta }),
          },
        ]
      : []),
    ...(canManage && puedeDescartar(consulta)
      ? [{ label: 'Descartar', icon: Ban, onSelect: () => void onDescartar(consulta) }]
      : []),
  ];

  return (
    <>
      <Stack sx={{ flex: 1, minHeight: 0 }}>
        <Tabs
          value={tab}
          onChange={(_event, value: ConsultaTab) => setTab(value)}
          aria-label="Estado de las consultas"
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
          pinActions
          onRowClick={({ row }) => setOpenId(row.id)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          emptyMessage={
            tab === 'PENDIENTE' ? 'No hay consultas por responder.' : 'No hay consultas en esta vista.'
          }
          toolbarExtra={
            <TextField
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por alumno, DNI, propuesta, edición o pregunta…"
              slotProps={{
                htmlInput: { 'aria-label': 'Buscar consultas' },
                input: {
                  startAdornment: (
                    <InputAdornment position="start" sx={{ ml: 1, mr: 0 }}>
                      <Search size={16} />
                    </InputAdornment>
                  ),
                },
              }}
              sx={{ width: { xs: '100%', sm: 400 } }}
            />
          }
        />
      </Stack>
      <ConsultaDrawer consultaId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
