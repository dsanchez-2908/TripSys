import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye } from 'lucide-react';
import { useMemo, useState } from 'react';
import { type Pago, pagosExportUrl } from '../../api/pagos';
import { AdvancedSearchPanel, type SearchValues } from '../../components/AdvancedSearchPanel';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { PageActions } from '../../components/layout/PageActions';
import { formatDate, formatMoney } from '../../lib/format';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { useEdicionPropuestaOptions } from '../ediciones/useEdicionPropuestaOptions';
import { BecaImporte } from '../becas/BecaImporte';
import { FacturaEstadoChip, PagoEstadoChip } from '../status/StatusChips';
import { PagoDetailDrawer } from './PagoDetailDrawer';
import { pagosQueryOptions } from './pagos.queries';
import { pagoSearchFields, toPagoFilter } from './pagos.search';

/**
 * Consulta de pagos con búsqueda avanzada (Administración, Supervisión y Contaduría). El filtrado y
 * el CSV los resuelve el servidor; validar un pago solo lo hacen Administración y Contaduría desde el detalle.
 */
export function ConsultaPagosPage() {
  const [values, setValues] = useState<SearchValues>({});
  const [openId, setOpenId] = useState<number | null>(null);
  const filter = useMemo(() => toPagoFilter(values), [values]);
  const { data, isFetching, error } = useQuery(pagosQueryOptions(filter));
  const options = useEdicionPropuestaOptions();
  const medios = useCatalogOptions('medios-pago');
  const fields = useMemo(
    () => pagoSearchFields({ ...options, mediosPago: medios.options }),
    [options, medios.options],
  );

  if (error) throw error;

  const pagos = data ?? [];
  const totalAprobado = pagos
    .filter((pago) => pago.estado === 'APROBADO')
    .reduce((sum, pago) => sum + pago.importe, 0);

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
      width: 150,
      valueGetter: (_value, row) =>
        row.concepto ?? (row.cuotaNumero !== null ? `Cuota ${row.cuotaNumero}` : '—'),
    },
    { field: 'medioPago', headerName: 'Medio', width: 140 },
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
    {
      field: 'estado',
      headerName: 'Estado',
      width: 120,
      renderCell: ({ row }) => <PagoEstadoChip estado={row.estado} />,
    },
    {
      field: 'facturaEstado',
      headerName: 'Factura',
      width: 130,
      valueGetter: (_value, row) => (row.solicitaFactura ? (row.facturaEstado ?? 'PENDIENTE') : 'Sin solicitud'),
      renderCell: ({ row }) => (
        <FacturaEstadoChip estado={row.solicitaFactura ? (row.facturaEstado ?? 'PENDIENTE') : null} />
      ),
    },
    {
      field: 'registradoManual',
      headerName: 'Origen',
      width: 170,
      valueGetter: (value: boolean) => (value ? 'Registrado en persona' : 'Informado por el alumno'),
    },
  ];

  const rowActions = (pago: Pago): RowAction[] => [
    { label: 'Ver detalle', icon: Eye, onSelect: () => setOpenId(pago.id) },
  ];

  return (
    <>
      <PageActions>
        <Button
          variant="outlined"
          startIcon={<Download size={16} />}
          component="a"
          href={pagosExportUrl(filter)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Exportar CSV
        </Button>
      </PageActions>
      <Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <AdvancedSearchPanel fields={fields} value={values} onApply={setValues} defaultOpen />
        <DataTable
          density="standard"
          rowHeight={52}
          rows={pagos}
          columns={columns}
          rowActions={rowActions}
          loading={isFetching}
          pinActions
          onRowClick={({ row }) => setOpenId(row.id)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          emptyMessage="No hay pagos que coincidan con la búsqueda."
          toolbarExtra={
            <Stack
              direction="row"
              spacing={3}
              sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}
              aria-live="polite"
            >
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                <strong>{pagos.length}</strong> {pagos.length === 1 ? 'pago' : 'pagos'}
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                Importe total aprobado: <strong>{formatMoney(totalAprobado)}</strong>
              </Typography>
            </Stack>
          }
        />
      </Stack>
      <PagoDetailDrawer pagoId={openId} onClose={() => setOpenId(null)} />
    </>
  );
}
