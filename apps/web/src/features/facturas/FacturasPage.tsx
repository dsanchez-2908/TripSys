import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Check, Eye } from 'lucide-react';
import { useState } from 'react';
import type { SolicitudFactura } from '../../api/pagos';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { ReasonDialog } from '../../components/ReasonDialog';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { useMe } from '../session/session.queries';
import { facturasQueryOptions, useGestionarFactura } from '../pagos/pagos.queries';
import { canOperatePagos } from '../pagos/pagos.rules';

type Estado = 'PENDIENTE' | 'GESTIONADA';

const FacturaEstadoChip = ({ estado }: { estado: Estado }) => (
  <StateChip
    tone={estado === 'GESTIONADA' ? 'success' : 'warning'}
    label={estado === 'GESTIONADA' ? 'Gestionada' : 'Pendiente'}
  />
);

/** Solicitudes de factura de los pagos. En esta etapa no se emite factura electrónica. */
export function FacturasPage() {
  const { role } = useMe();
  const canManage = canOperatePagos(role);
  const [estado, setEstado] = useState<Estado>('PENDIENTE');
  const [selected, setSelected] = useState<SolicitudFactura | null>(null);
  const { data, isFetching, error } = useQuery(facturasQueryOptions(estado));
  const gestionar = useGestionarFactura();

  if (error) throw error;

  const markManaged = (factura: SolicitudFactura) =>
    ReasonDialog.call({
      title: 'Marcar como gestionada',
      description: `Registrá que la factura de ${factura.alumno} ya fue gestionada fuera del sistema.`,
      label: 'Observación (opcional)',
      submitLabel: 'Marcar como gestionada',
      required: false,
      successMessage: 'Solicitud marcada como gestionada.',
      run: async (observacion) => {
        await gestionar.mutateAsync({ id: factura.id, observacion: observacion || null });
        setSelected(null);
      },
    });

  const columns: GridColDef<SolicitudFactura>[] = [
    { field: 'fechaPago', headerName: 'Fecha de pago', width: 130, valueGetter: (value: string) => formatDate(value) },
    { field: 'alumno', headerName: 'Alumno', flex: 1, minWidth: 180 },
    {
      field: 'propuesta',
      headerName: 'Propuesta · Edición',
      flex: 1.2,
      minWidth: 220,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    {
      field: 'importe',
      headerName: 'Importe',
      width: 130,
      align: 'right',
      headerAlign: 'right',
      valueFormatter: (value: number) => formatMoney(value),
    },
    { field: 'razonSocial', headerName: 'Razón social', flex: 1, minWidth: 170 },
    {
      field: 'numeroDocumento',
      headerName: 'Documento',
      width: 170,
      valueGetter: (_value, row) => `${row.tipoDocumento} ${row.numeroDocumento}`,
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 130,
      renderCell: ({ row }) => <FacturaEstadoChip estado={row.estado} />,
    },
  ];

  const rowActions = (factura: SolicitudFactura): RowAction[] => [
    { label: 'Ver datos de facturación', icon: Eye, onSelect: () => setSelected(factura) },
    ...(canManage && factura.estado === 'PENDIENTE'
      ? [{ label: 'Marcar como gestionada', icon: Check, onSelect: () => void markManaged(factura) }]
      : []),
  ];

  return (
    <>
      <Stack sx={{ flex: 1, minHeight: 0 }} spacing={2}>
        <Alert severity="info">
          En esta etapa el sistema <strong>no emite factura electrónica</strong>: solo registra los
          datos de facturación que pide el alumno para que Administración o Contaduría los gestione
          por fuera y marque la solicitud como gestionada.
        </Alert>
        <Tabs
          value={estado}
          onChange={(_event, value: Estado) => setEstado(value)}
          aria-label="Estado de las solicitudes"
          sx={{ flexShrink: 0 }}
        >
          <Tab value="PENDIENTE" label="Pendientes" />
          <Tab value="GESTIONADA" label="Gestionadas" />
        </Tabs>
        <DataTable
          rows={data ?? []}
          columns={columns}
          rowActions={rowActions}
          loading={isFetching}
          onRowClick={({ row }) => setSelected(row)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          searchPlaceholder="Buscar por alumno, razón social, documento…"
          emptyMessage="No hay solicitudes de factura en esta vista."
        />
      </Stack>
      <DetailDrawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="Datos de facturación"
        subtitle={selected ? `${selected.alumno} · ${formatMoney(selected.importe)}` : undefined}
      >
        {selected && (
          <Stack spacing={3}>
            <FacturaEstadoChip estado={selected.estado} />
            <FieldList
              items={[
                { label: 'Razón social / titular', value: selected.razonSocial, wide: true },
                { label: 'Tipo de documento', value: selected.tipoDocumento },
                { label: 'Número', value: selected.numeroDocumento },
                { label: 'Condición fiscal', value: selected.condicionFiscal },
                { label: 'Tipo de comprobante', value: selected.tipoComprobante },
                { label: 'Domicilio fiscal', value: selected.domicilioFiscal, wide: true },
                { label: 'Email de facturación', value: selected.emailFacturacion, wide: true },
                { label: 'Alumno', value: selected.alumno },
                { label: 'Pago', value: `${formatMoney(selected.importe)} · ${formatDate(selected.fechaPago)}` },
                { label: 'Propuesta', value: selected.propuesta },
                { label: 'Edición', value: selected.edicion },
                { label: 'Solicitada', value: formatDateTime(selected.createdAt) },
                { label: 'Gestionada por', value: selected.gestionadoPor },
                { label: 'Fecha de gestión', value: selected.gestionAt ? formatDateTime(selected.gestionAt) : null },
                { label: 'Observación', value: selected.observacion, wide: true },
              ]}
            />
            {selected.estado === 'PENDIENTE' && selected.estadoPago !== 'APROBADO' && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                El pago todavía no está aprobado.
              </Typography>
            )}
            {canManage && selected.estado === 'PENDIENTE' && (
              <div>
                <Button variant="contained" onClick={() => void markManaged(selected)}>
                  Marcar como gestionada
                </Button>
              </div>
            )}
          </Stack>
        )}
      </DetailDrawer>
      <ReasonDialog />
    </>
  );
}
