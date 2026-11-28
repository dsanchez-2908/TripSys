import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import type { CuotaPendiente } from '../../api/pagos';
import { DataTable } from '../../components/data-table/DataTable';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { CuotaCondicionChip } from '../status/StatusChips';
import { BecaImporte } from '../becas/BecaImporte';
import { cuotasVencidasQueryOptions } from './pagos.queries';

const columns: GridColDef<CuotaPendiente>[] = [
  {
    field: 'condicion',
    headerName: 'Condición',
    width: 130,
    renderCell: ({ row }) => <CuotaCondicionChip condicion={row.condicion} />,
  },
  {
    field: 'alumno',
    headerName: 'Alumno',
    flex: 1.2,
    minWidth: 200,
    valueGetter: (_value, row) => `${row.alumno} ${row.dni}`,
    renderCell: ({ row }) => (
      <Stack sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>
          {row.alumno}
        </Typography>
        <Typography noWrap sx={{ fontSize: 12, color: 'text.secondary', lineHeight: 1.2 }}>
          DNI {row.dni}
        </Typography>
      </Stack>
    ),
  },
  {
    field: 'propuesta',
    headerName: 'Propuesta · Edición',
    flex: 1.4,
    minWidth: 240,
    valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
  },
  { field: 'concepto', headerName: 'Concepto', flex: 1, minWidth: 150 },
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
    field: 'pagoEnValidacion',
    headerName: 'Pago informado',
    width: 160,
    renderCell: ({ row }) =>
      row.pagoEnValidacion ? <StateChip tone="info" label="En validación" /> : <span>—</span>,
    valueGetter: (value: boolean) => (value ? 'En validación' : '—'),
  },
];

/** Cuotas impagas pasadas de su vencimiento: en gracia (dentro de la tolerancia) o vencidas. */
export function CuotasVencidasPage() {
  const { data } = useSuspenseQuery(cuotasVencidasQueryOptions);

  return (
    <Stack sx={{ flex: 1, minHeight: 0 }}>
      <DataTable
      density="standard"
      rowHeight={52}
        rows={data}
        columns={columns}
        searchPlaceholder="Buscar por alumno, DNI, propuesta…"
        emptyMessage="No hay cuotas vencidas."
      />
    </Stack>
  );
}
