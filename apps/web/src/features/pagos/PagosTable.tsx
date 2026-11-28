import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { Check, Eye, Paperclip, X } from 'lucide-react';
import type { Role } from '../../api/me';
import type { Pago } from '../../api/pagos';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { ReasonDialog } from '../../components/ReasonDialog';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import { PagoEstadoChip } from '../status/StatusChips';
import { BecaImporte } from '../becas/BecaImporte';
import { useApprovePago, useRejectPago } from './pagos.queries';
import { canValidatePago } from './pagos.rules';

type PagosTableProps = {
  pagos: Pago[];
  role: Role;
  loading?: boolean;
  onOpen: (id: number) => void;
};

export function PagosTable({ pagos, role, loading, onOpen }: PagosTableProps) {
  const approve = useApprovePago();
  const reject = useRejectPago();

  const onApprove = async (pago: Pago) => {
    const confirmed = await ConfirmDialog.call({
      title: 'Aprobar pago',
      message: `Vas a confirmar el pago de ${formatMoney(pago.importe)} de ${pago.alumno}.`,
      confirmLabel: 'Aprobar',
    });
    if (!confirmed) return;
    approve.mutate(pago.id, {
      onSuccess: () => notify.success('Pago aprobado.'),
      onError: (error) => notify.error(error.message),
    });
  };

  const onReject = (pago: Pago) =>
    ReasonDialog.call({
      title: 'Rechazar pago',
      description: 'El alumno va a ver el motivo para poder informar el pago de nuevo.',
      label: 'Motivo del rechazo',
      submitLabel: 'Rechazar pago',
      destructive: true,
      successMessage: 'Pago rechazado.',
      run: (motivo) => reject.mutateAsync({ id: pago.id, motivo }),
    });

  const columns: GridColDef<Pago>[] = [
    { field: 'fecha', headerName: 'Fecha', width: 110, valueGetter: (value: string) => formatDate(value) },
    {
      field: 'alumno',
      headerName: 'Alumno',
      flex: 1.2,
      minWidth: 200,
      valueGetter: (_value, row) => `${row.alumno} ${row.dni}`,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>
            {row.alumno}
          </Typography>
          <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.2 }}>
            DNI {row.dni}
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
      field: 'concepto',
      headerName: 'Concepto',
      width: 160,
      valueGetter: (_value, row) =>
        row.concepto ?? (row.cuotaNumero !== null ? `Cuota ${row.cuotaNumero}` : '—'),
    },
    {
      field: 'importe',
      headerName: 'Importe',
      width: 230,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => (
        <BecaImporte importe={row.importe} importeOriginal={row.cuotaImporteOriginal} align="right" />
      ),
    },
    { field: 'medioPago', headerName: 'Medio', width: 150 },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 130,
      renderCell: ({ row }) => <PagoEstadoChip estado={row.estado} />,
    },
    {
      field: 'extras',
      headerName: '',
      width: 150,
      sortable: false,
      valueGetter: (_value, row) => [row.tieneComprobante && 'comprobante', row.solicitaFactura && 'factura'].filter(Boolean).join(' '),
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', height: '100%' }}>
          {row.tieneComprobante && <Paperclip size={14} aria-label="Tiene comprobante" />}
          {row.solicitaFactura && (
            <StateChip
              tone={row.facturaEstado === 'GESTIONADA' ? 'success' : 'info'}
              label={row.facturaEstado === 'GESTIONADA' ? 'Factura lista' : 'Factura'}
            />
          )}
        </Stack>
      ),
    },
  ];

  const rowActions = (pago: Pago): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => onOpen(pago.id) },
    ...(canValidatePago(role, pago)
      ? [
          { label: 'Aprobar', icon: Check, onSelect: () => void onApprove(pago) },
          { label: 'Rechazar', icon: X, tone: 'destructive' as const, onSelect: () => void onReject(pago) },
        ]
      : []),
  ];

  return (
    <DataTable
      density="standard"
      rowHeight={52}
      rows={pagos}
      columns={columns}
      rowActions={rowActions}
      loading={loading}
      onRowClick={({ row }) => onOpen(row.id)}
      sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      searchPlaceholder="Buscar por alumno, DNI, propuesta…"
      emptyMessage="No hay pagos en esta vista."
    />
  );
}
