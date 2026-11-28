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
import { Download, FileText, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import {
  type CuotaPendiente,
  type Pago,
  comprobanteUrl,
  facturaUrl,
} from '../../api/portal-alumno';
import { DataTable } from '../../components/data-table/DataTable';
import { PageActions } from '../../components/layout/PageActions';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import { misInscripcionesQueryOptions, misPagosQueryOptions } from './alumno.queries';
import { ImporteConBeca } from './ImporteConBeca';
import { InformarPagoDialog } from './InformarPagoDialog';
import { becaPendiente, cuotaBadge, PAGO_BADGES } from './portal-alumno.rules';

type MisPagosPageProps = {
  /** Inscripción cuya primera cuota se abre en el formulario al entrar (viene de «Informar pago»). */
  inscripcionId?: number;
  cuotaId?: number;
};

/** Inscripciones con la beca en evaluación: el API no deja informar pagos hasta que se resuelva. */
type Bloqueadas = ReadonlySet<number>;

/** Cuotas que se pueden informar: sin pago en validación ni beca en evaluación. */
export function informables(cuotas: CuotaPendiente[], bloqueadas: Bloqueadas): CuotaPendiente[] {
  return cuotas.filter((cuota) => !cuota.pagoEnValidacion && !bloqueadas.has(cuota.inscripcionId));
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

/** Factura del pago: archivo para ver o descargar, o el estado del trámite si todavía no está. */
function FacturaCell({ pago }: { pago: Pago }) {
  if (pago.facturaDisponible) {
    return (
      <Stack direction="row" spacing={1.5} sx={{ py: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}>
        <Link
          href={facturaUrl(pago.id)}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
        >
          <FileText size={14} aria-hidden /> Ver factura
        </Link>
        <Link
          href={facturaUrl(pago.id)}
          download
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}
        >
          <Download size={14} aria-hidden /> Descargar factura
        </Link>
      </Stack>
    );
  }
  if (pago.facturaEstado === 'PENDIENTE') return <StateChip tone="warning" label="Factura en trámite" />;
  // Gestionada sin archivo: solicitudes anteriores a que Contaduría subiera la factura.
  if (pago.facturaEstado === 'GESTIONADA') return <StateChip tone="success" label="Factura emitida" />;
  return <Typography sx={{ color: 'text.secondary' }}>—</Typography>;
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
      width: 190,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => (
        <ImporteConBeca
          importe={row.importe}
          importeOriginal={row.cuotaImporteOriginal}
          align="end"
        />
      ),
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
    {
      field: 'facturaEstado',
      headerName: 'Factura',
      width: 200,
      sortable: false,
      renderCell: ({ row }) => <FacturaCell pago={row} />,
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
              <ImporteConBeca importe={pago.importe} importeOriginal={pago.cuotaImporteOriginal} bold />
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
            <FacturaCell pago={pago} />
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

function openInform(cuotas: CuotaPendiente[], bloqueadas: Bloqueadas, cuotaId?: number) {
  return InformarPagoDialog.call({ cuotas: informables(cuotas, bloqueadas), cuotaId });
}

type CuotasProps = { cuotas: CuotaPendiente[]; bloqueadas: Bloqueadas };

function CuotaAction({ cuota, cuotas, bloqueadas }: CuotasProps & { cuota: CuotaPendiente }) {
  if (cuota.pagoEnValidacion) return <StateChip tone="warning" label="Pago en validación" />;
  if (bloqueadas.has(cuota.inscripcionId)) return <StateChip tone="warning" label="Beca en evaluación" />;
  return (
    <Button size="small" variant="outlined" onClick={() => openInform(cuotas, bloqueadas, cuota.id)}>
      Informar pago
    </Button>
  );
}

function CuotasTable({ cuotas, bloqueadas }: CuotasProps) {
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
      width: 190,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => (
        <ImporteConBeca importe={row.importe} importeOriginal={row.importeOriginal} align="end" />
      ),
    },
    {
      field: 'condicion',
      headerName: 'Condición',
      width: 130,
      renderCell: ({ row }) => <StateChip {...cuotaBadge(row)} />,
      valueGetter: (_value, row) => cuotaBadge(row).label,
    },
    {
      field: 'accion',
      headerName: '',
      width: 170,
      sortable: false,
      filterable: false,
      renderCell: ({ row }) => <CuotaAction cuota={row} cuotas={cuotas} bloqueadas={bloqueadas} />,
    },
  ];

  return (
    <DataTable
      rows={cuotas}
      columns={columns}
      fit="content"
      getRowHeight={() => 'auto'}
      emptyMessage="No tenés cuotas pendientes."
      initialState={{ sorting: { sortModel: [{ field: 'vencimiento', sort: 'asc' }] } }}
    />
  );
}

function CuotasCards({ cuotas, bloqueadas }: CuotasProps) {
  if (cuotas.length === 0) return <EmptyState>No tenés cuotas pendientes.</EmptyState>;
  return (
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {cuotas.map((cuota) => (
        <Paper key={cuota.id} variant="outlined" sx={{ p: 1.5 }}>
          <Stack spacing={0.75}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
              <ImporteConBeca importe={cuota.importe} importeOriginal={cuota.importeOriginal} bold />
              <StateChip {...cuotaBadge(cuota)} />
            </Stack>
            <Typography sx={{ fontSize: 13 }}>
              {cuota.propuesta} · {cuota.edicion}
            </Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
              {cuota.concepto} · vence {formatDate(cuota.vencimiento)}
            </Typography>
            <Box>
              <CuotaAction cuota={cuota} cuotas={cuotas} bloqueadas={bloqueadas} />
            </Box>
          </Stack>
        </Paper>
      ))}
    </Stack>
  );
}

export function MisPagosPage({ inscripcionId, cuotaId }: MisPagosPageProps) {
  const { data } = useSuspenseQuery(misPagosQueryOptions);
  const { data: inscripciones } = useSuspenseQuery(misInscripcionesQueryOptions);
  const bloqueadas: Bloqueadas = new Set(
    inscripciones.filter(becaPendiente).map((inscripcion) => inscripcion.id),
  );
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
        informables(data.cuotasPendientes, bloqueadas).find(
          (cuota) => cuota.inscripcionId === inscripcionId,
        );
      void openInform(data.cuotasPendientes, bloqueadas, target?.id);
    }, 0);
    return () => clearTimeout(timer);
  }, [inscripcionId, cuotaId, data.cuotasPendientes, inscripciones]);

  return (
    <>
      <PageActions>
        <Button
          variant="contained"
          startIcon={<Plus size={16} />}
          onClick={() => openInform(data.cuotasPendientes, bloqueadas)}
        >
          Informar pago
        </Button>
      </PageActions>
      <Stack spacing={2}>
        <Section title="Cuotas pendientes" flush>
          {compact ? (
            <CuotasCards cuotas={data.cuotasPendientes} bloqueadas={bloqueadas} />
          ) : (
            <CuotasTable cuotas={data.cuotasPendientes} bloqueadas={bloqueadas} />
          )}
        </Section>
        <Section title="Pagos informados" flush>
          {compact ? <PagosCards pagos={data.pagos} /> : <PagosTable pagos={data.pagos} />}
        </Section>
      </Stack>
      <InformarPagoDialog />
    </>
  );
}
