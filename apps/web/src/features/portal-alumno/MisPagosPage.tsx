import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import { FileText, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { type CuotaPendiente, type Pago, comprobanteUrl } from '../../api/portal-alumno';
import { DataTable } from '../../components/data-table/DataTable';
import { PageActions } from '../../components/layout/PageActions';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import { misPagosQueryOptions } from './alumno.queries';
import { InformarPagoDialog } from './InformarPagoDialog';
import { CONDICION_BADGES, PAGO_BADGES } from './portal-alumno.rules';

type MisPagosPageProps = {
  /** Inscripción cuya primera cuota se abre en el formulario al entrar (viene de «Informar pago»). */
  inscripcionId?: number;
  cuotaId?: number;
};

/** Cuotas que se pueden informar: las que no tienen ya un pago esperando validación. */
export function informables(cuotas: CuotaPendiente[]): CuotaPendiente[] {
  return cuotas.filter((cuota) => !cuota.pagoEnValidacion);
}

function ComprobanteLink({ pago }: { pago: Pago }) {
  if (!pago.tieneComprobante) return <Typography sx={{ color: 'text.secondary' }}>—</Typography>;
  return (
    <Link
      href={comprobanteUrl(pago.id)}
      target="_blank"
      rel="noopener noreferrer"
      sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
    >
      <FileText size={14} aria-hidden /> Ver
    </Link>
  );
}

function PagoEstado({ pago }: { pago: Pago }) {
  return (
    <Stack spacing={0.5} sx={{ alignItems: 'flex-start', py: 0.5 }}>
      <StateChip {...PAGO_BADGES[pago.estado]} />
      {pago.estado === 'RECHAZADO' && pago.motivoRechazo && (
        <Typography sx={{ fontSize: 12, color: 'error.main', whiteSpace: 'normal', lineHeight: 1.3 }}>
          {pago.motivoRechazo}
        </Typography>
      )}
    </Stack>
  );
}

function PagosTable({ pagos }: { pagos: Pago[] }) {
  const columns: GridColDef<Pago>[] = [
    { field: 'fecha', headerName: 'Fecha', width: 110, valueFormatter: (value: string) => formatDate(value) },
    {
      field: 'propuesta',
      headerName: 'Propuesta',
      flex: 1.4,
      minWidth: 220,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    {
      field: 'concepto',
      headerName: 'Concepto',
      flex: 1,
      minWidth: 130,
      valueGetter: (_value, row) => row.concepto ?? '—',
    },
    { field: 'medioPago', headerName: 'Medio', width: 140 },
    {
      field: 'importe',
      headerName: 'Importe',
      width: 130,
      align: 'right',
      headerAlign: 'right',
      valueFormatter: (value: number) => formatMoney(value),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      flex: 1,
      minWidth: 200,
      renderCell: ({ row }) => <PagoEstado pago={row} />,
      valueGetter: (_value, row) => PAGO_BADGES[row.estado].label,
    },
    {
      field: 'comprobanteNombre',
      headerName: 'Comprobante',
      width: 120,
      sortable: false,
      renderCell: ({ row }) => <ComprobanteLink pago={row} />,
    },
  ];

  return (
    <DataTable
      rows={pagos}
      columns={columns}
      fit="content"
      getRowHeight={() => 'auto'}
      emptyMessage="Todavía no informaste ningún pago."
      initialState={{ sorting: { sortModel: [{ field: 'fecha', sort: 'desc' }] } }}
    />
  );
}

function PagosCards({ pagos }: { pagos: Pago[] }) {
  if (pagos.length === 0) return <EmptyState>Todavía no informaste ningún pago.</EmptyState>;
  return (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {pagos.map((pago) => (
        <Paper key={pago.id} variant="outlined" sx={{ p: 1.5 }}>
          <Stack spacing={0.75}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>{formatMoney(pago.importe)}</Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{formatDate(pago.fecha)}</Typography>
            </Stack>
            <Typography sx={{ fontSize: 13 }}>
              {pago.propuesta} · {pago.edicion}
            </Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              {pago.concepto ?? 'Pago'} · {pago.medioPago}
            </Typography>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
              <PagoEstado pago={pago} />
              <ComprobanteLink pago={pago} />
            </Stack>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

function openInform(cuotas: CuotaPendiente[], cuotaId?: number) {
  return InformarPagoDialog.call({ cuotas: informables(cuotas), cuotaId });
}

function CuotaAction({ cuota, cuotas }: { cuota: CuotaPendiente; cuotas: CuotaPendiente[] }) {
  if (cuota.pagoEnValidacion) return <StateChip tone="warning" label="Pago en validación" />;
  return (
    <Button size="small" variant="outlined" onClick={() => openInform(cuotas, cuota.id)}>
      Informar pago
    </Button>
  );
}

function CuotasTable({ cuotas }: { cuotas: CuotaPendiente[] }) {
  const columns: GridColDef<CuotaPendiente>[] = [
    {
      field: 'propuesta',
      headerName: 'Propuesta',
      flex: 1.4,
      minWidth: 220,
      valueGetter: (_value, row) => `${row.propuesta} · ${row.edicion}`,
    },
    { field: 'concepto', headerName: 'Concepto', flex: 1, minWidth: 130 },
    { field: 'vencimiento', headerName: 'Vencimiento', width: 120, valueFormatter: (value: string) => formatDate(value) },
    {
      field: 'importe',
      headerName: 'Importe',
      width: 130,
      align: 'right',
      headerAlign: 'right',
      valueFormatter: (value: number) => formatMoney(value),
    },
    {
      field: 'condicion',
      headerName: 'Condición',
      width: 130,
      renderCell: ({ row }) => <StateChip {...CONDICION_BADGES[row.condicion]} />,
      valueGetter: (_value, row) => CONDICION_BADGES[row.condicion].label,
    },
    {
      field: 'accion',
      headerName: '',
      width: 170,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => <CuotaAction cuota={row} cuotas={cuotas} />,
    },
  ];

  return (
    <DataTable
      rows={cuotas}
      columns={columns}
      fit="content"
      emptyMessage="No tenés cuotas pendientes."
      initialState={{ sorting: { sortModel: [{ field: 'vencimiento', sort: 'asc' }] } }}
    />
  );
}

function CuotasCards({ cuotas }: { cuotas: CuotaPendiente[] }) {
  if (cuotas.length === 0) return <EmptyState>No tenés cuotas pendientes.</EmptyState>;
  return (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {cuotas.map((cuota) => (
        <Paper key={cuota.id} variant="outlined" sx={{ p: 1.5 }}>
          <Stack spacing={0.75}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>{formatMoney(cuota.importe)}</Typography>
              <StateChip {...CONDICION_BADGES[cuota.condicion]} />
            </Stack>
            <Typography sx={{ fontSize: 13 }}>
              {cuota.propuesta} · {cuota.edicion}
            </Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              {cuota.concepto} · vence {formatDate(cuota.vencimiento)}
            </Typography>
            <Box>
              <CuotaAction cuota={cuota} cuotas={cuotas} />
            </Box>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

export function MisPagosPage({ inscripcionId, cuotaId }: MisPagosPageProps) {
  const { data } = useSuspenseQuery(misPagosQueryOptions);
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('lg'));
  const autoOpened = useRef(false);

  // Llegar desde «Informar pago» (tras inscribirse o desde Mis propuestas) abre el formulario.
  // El timeout evita que el doble efecto de StrictMode desmonte el diálogo recién abierto.
  useEffect(() => {
    if (autoOpened.current || (!inscripcionId && !cuotaId)) return;
    const timer = setTimeout(() => {
      autoOpened.current = true;
      const target =
        data.cuotasPendientes.find((cuota) => cuota.id === cuotaId) ??
        informables(data.cuotasPendientes).find((cuota) => cuota.inscripcionId === inscripcionId);
      void openInform(data.cuotasPendientes, target?.id);
    }, 0);
    return () => clearTimeout(timer);
  }, [inscripcionId, cuotaId, data.cuotasPendientes]);

  return (
    <>
      <PageActions>
        <Button
          variant="contained"
          startIcon={<Plus size={16} />}
          onClick={() => openInform(data.cuotasPendientes)}
        >
          Informar pago
        </Button>
      </PageActions>
      <Stack spacing={2}>
        <Section title="Cuotas pendientes" flush>
          {compact ? <CuotasCards cuotas={data.cuotasPendientes} /> : <CuotasTable cuotas={data.cuotasPendientes} />}
        </Section>
        <Section title="Pagos informados" flush>
          {compact ? <PagosCards pagos={data.pagos} /> : <PagosTable pagos={data.pagos} />}
        </Section>
      </Stack>
      <InformarPagoDialog />
    </>
  );
}
