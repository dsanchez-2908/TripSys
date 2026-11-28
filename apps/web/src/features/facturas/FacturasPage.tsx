import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Eye, FileDown, FileUp, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { type FacturaEstado, facturaUrl, type SolicitudFactura } from '../../api/pagos';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { facturasQueryOptions } from '../pagos/pagos.queries';
import { canOperatePagos } from '../pagos/pagos.rules';
import { useMe } from '../session/session.queries';
import { FacturaEstadoChip } from '../status/StatusChips';
import { SubirFacturaDialog } from './SubirFacturaDialog';

const openFactura = (factura: SolicitudFactura) =>
  window.open(facturaUrl(factura.pagoId), '_blank', 'noopener,noreferrer');

/** Solicitudes de factura de los pagos: Administración y Contaduría suben el archivo; Supervisión lo ve. */
export function FacturasPage() {
  const { role } = useMe();
  const canManage = canOperatePagos(role);
  const [estado, setEstado] = useState<FacturaEstado>('PENDIENTE');
  const [selected, setSelected] = useState<SolicitudFactura | null>(null);
  const { data, isFetching, error } = useQuery(facturasQueryOptions(estado));

  if (error) throw error;

  const upload = async (factura: SolicitudFactura) => {
    if (await SubirFacturaDialog.call({ factura })) setSelected(null);
  };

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
    {
      field: 'archivoNombre',
      headerName: 'Archivo',
      flex: 1,
      minWidth: 170,
      valueGetter: (_value, row) =>
        row.archivoDisponible ? `${row.archivoNombre ?? 'Factura'} · ${formatDate(row.archivoAt)}` : '—',
    },
  ];

  const rowActions = (factura: SolicitudFactura): RowAction[] => [
    { label: 'Ver datos de facturación', icon: Eye, onSelect: () => setSelected(factura) },
    ...(factura.archivoDisponible
      ? [{ label: 'Ver / descargar factura', icon: FileDown, onSelect: () => openFactura(factura) }]
      : []),
    ...(canManage
      ? [
          factura.archivoDisponible
            ? { label: 'Reemplazar archivo', icon: RefreshCw, onSelect: () => void upload(factura) }
            : { label: 'Subir factura', icon: FileUp, onSelect: () => void upload(factura) },
        ]
      : []),
  ];

  return (
    <>
      <Stack sx={{ flex: 1, minHeight: 0 }} spacing={2}>
        <Alert severity="info">
          El sistema <strong>no emite factura electrónica</strong>: Administración o Contaduría
          sube el archivo de la factura (PDF, JPG o PNG) de cada pago aprobado, la solicitud queda
          gestionada y el alumno la descarga desde «Mis pagos».
        </Alert>
        <Tabs
          value={estado}
          onChange={(_event, value: FacturaEstado) => setEstado(value)}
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
                { label: 'Archivo', value: selected.archivoDisponible ? selected.archivoNombre ?? 'Factura' : null },
                { label: 'Archivo subido', value: selected.archivoAt ? formatDateTime(selected.archivoAt) : null },
                { label: 'Observación', value: selected.observacion, wide: true },
              ]}
            />
            {selected.estadoPago !== 'APROBADO' && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                El pago todavía no está aprobado: no se puede subir la factura hasta que lo esté.
              </Typography>
            )}
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              {selected.archivoDisponible && (
                <Button
                  variant="outlined"
                  startIcon={<FileDown size={16} />}
                  onClick={() => openFactura(selected)}
                >
                  Ver / descargar factura
                </Button>
              )}
              {canManage && (
                <Button
                  variant={selected.archivoDisponible ? 'outlined' : 'contained'}
                  startIcon={selected.archivoDisponible ? <RefreshCw size={16} /> : <FileUp size={16} />}
                  onClick={() => void upload(selected)}
                >
                  {selected.archivoDisponible ? 'Reemplazar archivo' : 'Subir factura'}
                </Button>
              )}
            </Stack>
          </Stack>
        )}
      </DetailDrawer>
      <SubirFacturaDialog />
    </>
  );
}
