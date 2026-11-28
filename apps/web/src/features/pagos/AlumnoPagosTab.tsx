import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { CuotaPendiente, Pago } from '../../api/pagos';
import { DataTable } from '../../components/data-table/DataTable';
import { SectionCard } from '../../components/SectionCard';
import { formatDate } from '../../lib/format';
import { CuotaCondicionChip, PagoEstadoChip } from '../status/StatusChips';
import { BecaImporte } from '../becas/BecaImporte';
import { PagoDetailDrawer } from './PagoDetailDrawer';
import { pagosDeAlumnoQueryOptions } from './pagos.queries';

const pagosColumns: GridColDef<Pago>[] = [
  { field: 'fecha', headerName: 'Fecha', width: 110, valueGetter: (value: string) => formatDate(value) },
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
    valueGetter: (_value, row) => row.concepto ?? (row.cuotaNumero !== null ? `Cuota ${row.cuotaNumero}` : '—'),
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
];

const pendientesColumns: GridColDef<CuotaPendiente>[] = [
  {
    field: 'propuesta',
    headerName: 'Propuesta · Edición',
    flex: 1.4,
    minWidth: 240,
    valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
  },
  { field: 'concepto', headerName: 'Concepto', flex: 1, minWidth: 160 },
  {
    field: 'vencimiento',
    headerName: 'Vencimiento',
    width: 130,
    valueGetter: (value: string) => formatDate(value),
  },
  {
    field: 'importe',
    headerName: 'Importe',
    width: 230,
    align: 'right',
    headerAlign: 'right',
    renderCell: ({ row }) => (
      <BecaImporte importe={row.importe} importeOriginal={row.importeOriginal} align="right" />
    ),
  },
  {
    field: 'condicion',
    headerName: 'Condición',
    width: 130,
    renderCell: ({ row }) => <CuotaCondicionChip condicion={row.condicion} />,
  },
  {
    field: 'pagoEnValidacion',
    headerName: 'Pago',
    width: 170,
    valueGetter: (value: boolean) => (value ? 'En validación' : '—'),
  },
];

/** Pagos realizados y cuotas pendientes del alumno (pestaña "Pagos" del legajo). */
export function AlumnoPagosTab({ alumnoId }: { alumnoId: number }) {
  const { data } = useSuspenseQuery(pagosDeAlumnoQueryOptions(alumnoId));
  const [openId, setOpenId] = useState<number | null>(null);

  return (
    <Stack spacing={3}>
      <SectionCard title={`Pagos realizados (${data.pagos.length})`}>
        <DataTable
          rows={data.pagos}
          columns={pagosColumns}
          fit="content"
          onRowClick={({ row }) => setOpenId(row.id)}
          sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
          emptyMessage="El alumno todavía no informó pagos."
        />
      </SectionCard>
      <SectionCard title={`Pagos pendientes (${data.cuotasPendientes.length})`}>
        <DataTable
          rows={data.cuotasPendientes}
          columns={pendientesColumns}
          fit="content"
          emptyMessage="No tiene cuotas pendientes."
        />
      </SectionCard>
      <PagoDetailDrawer pagoId={openId} onClose={() => setOpenId(null)} />
    </Stack>
  );
}
