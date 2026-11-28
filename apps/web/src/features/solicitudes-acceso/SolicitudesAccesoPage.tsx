import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Eye, UserCheck } from 'lucide-react';
import { useState } from 'react';
import type { AccessRequest, AccessRequestEstado } from '../../api/solicitudes-acceso';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { StateChip } from '../../components/StateChip';
import { formatDateTime } from '../../lib/format';
import { AtenderSolicitudDialog } from './AtenderSolicitudDialog';
import { accessRequestsQueryOptions } from './solicitudes-acceso.queries';

const EstadoChip = ({ estado }: { estado: AccessRequestEstado }) => (
  <StateChip
    tone={estado === 'ATENDIDA' ? 'success' : 'warning'}
    label={estado === 'ATENDIDA' ? 'Atendida' : 'Pendiente'}
    pulse={estado === 'PENDIENTE'}
  />
);

/** Pedidos de ayuda que dejaron personas que no pudieron recuperar su acceso solas. */
export function SolicitudesAccesoPage() {
  const [estado, setEstado] = useState<AccessRequestEstado>('PENDIENTE');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, isFetching, error } = useQuery(accessRequestsQueryOptions(estado));

  if (error) throw error;

  const rows = data ?? [];
  const selected = rows.find((row) => row.id === selectedId) ?? null;

  const attend = async (request: AccessRequest) => {
    if (await AtenderSolicitudDialog.call({ request })) setSelectedId(null);
  };

  const columns: GridColDef<AccessRequest>[] = [
    {
      field: 'createdAt',
      headerName: 'Recibida',
      width: 150,
      valueGetter: (value: string) => formatDateTime(value),
    },
    { field: 'nombre', headerName: 'Nombre', flex: 1, minWidth: 180 },
    { field: 'contacto', headerName: 'Contacto', flex: 1, minWidth: 190 },
    {
      field: 'identificador',
      headerName: 'Usuario / email indicado',
      flex: 1,
      minWidth: 180,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 130,
      renderCell: ({ row }) => <EstadoChip estado={row.estado} />,
    },
    ...(estado === 'ATENDIDA'
      ? [
          {
            field: 'atendidaPor',
            headerName: 'Atendida por',
            flex: 1,
            minWidth: 170,
            valueGetter: (_value, row) =>
              row.atendidaPor ? `${row.atendidaPor} · ${formatDateTime(row.atendidaAt)}` : '—',
          } as GridColDef<AccessRequest>,
        ]
      : []),
  ];

  const rowActions = (request: AccessRequest): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => setSelectedId(request.id) },
    ...(request.estado === 'PENDIENTE'
      ? [{ label: 'Atender', icon: UserCheck, onSelect: () => void attend(request) }]
      : []),
  ];

  return (
    <>
      <Stack sx={{ flex: 1, minHeight: 0 }} spacing={2}>
        <Tabs
          value={estado}
          onChange={(_event, value: AccessRequestEstado) => setEstado(value)}
          aria-label="Estado de las solicitudes"
          sx={{ flexShrink: 0 }}
        >
          <Tab value="PENDIENTE" label="Pendientes" />
          <Tab value="ATENDIDA" label="Atendidas" />
        </Tabs>
        <DataTable
          rows={rows}
          columns={columns}
          rowActions={rowActions}
          loading={isFetching}
          onRowClick={({ row }) => setSelectedId(row.id)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          searchPlaceholder="Buscar por nombre, contacto o usuario…"
          emptyMessage={
            estado === 'PENDIENTE' ? 'No hay solicitudes pendientes.' : 'Todavía no se atendió ninguna.'
          }
        />
      </Stack>
      <DetailDrawer
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title="Solicitud de acceso"
        subtitle={selected ? `${selected.nombre} · ${formatDateTime(selected.createdAt)}` : undefined}
      >
        {selected && (
          <Stack spacing={3}>
            <EstadoChip estado={selected.estado} />
            <FieldList
              items={[
                { label: 'Nombre', value: selected.nombre },
                { label: 'Contacto', value: selected.contacto },
                { label: 'Usuario / email indicado', value: selected.identificador, wide: true },
                { label: 'Mensaje', value: selected.mensaje, wide: true },
                { label: 'Recibida', value: formatDateTime(selected.createdAt) },
                { label: 'Usuario atendido', value: selected.usuarioObjetivo },
                { label: 'Atendida por', value: selected.atendidaPor },
                { label: 'Fecha de atención', value: selected.atendidaAt ? formatDateTime(selected.atendidaAt) : null },
                { label: 'Observación', value: selected.observacion, wide: true },
              ]}
            />
            {selected.estado === 'PENDIENTE' && (
              <div>
                <Button variant="contained" startIcon={<UserCheck size={16} />} onClick={() => void attend(selected)}>
                  Atender
                </Button>
              </div>
            )}
          </Stack>
        )}
      </DetailDrawer>
      <AtenderSolicitudDialog />
    </>
  );
}
