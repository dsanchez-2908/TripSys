import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { createLink } from '@tanstack/react-router';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Cuota, Inscripcion, InscripcionComponente } from '../../api/inscripciones';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { DetailDrawer } from '../../components/DetailDrawer';
import { FieldList } from '../../components/FieldList';
import { LoadingScreen } from '../../components/LoadingScreen';
import { ReasonDialog } from '../../components/ReasonDialog';
import { SectionCard } from '../../components/SectionCard';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatDateTime } from '../../lib/format';
import { ofertasQueryOptions } from '../ediciones/ediciones.queries';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { ComponenteEstadoChip, CuotaCondicionChip, InscripcionEstadoChip, SOLICITUD_BECA_LABELS, SolicitudBecaEstadoChip } from '../status/StatusChips';
import { APLICA_A_LABELS, descuentoLabel } from '../becas/becas.format';
import { BecaImporte } from '../becas/BecaImporte';
import { CerrarInscripcionDialog } from './CerrarInscripcionDialog';
import {
  cuotasQueryOptions,
  inscripcionComponentesQueryOptions,
  inscripcionQueryOptions,
  useCancelInscripcion,
  useSelectComponente,
  useSetComponenteResultado,
  useUnselectComponente,
} from './inscripciones.queries';
import { canCancel, canClose, canManageInscripciones, canSeeComponentes } from './inscripciones.rules';

const RouterLink = createLink(Link);

const cuotaColumns: GridColDef<Cuota>[] = [
  { field: 'concepto', headerName: 'Concepto', flex: 1, minWidth: 160 },
  { field: 'vencimiento', headerName: 'Vencimiento', width: 120, valueGetter: (value: string) => formatDate(value) },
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
    width: 120,
    renderCell: ({ row }) => <CuotaCondicionChip condicion={row.condicion} />,
  },
];

function CuotasSection({ inscripcionId }: { inscripcionId: number }) {
  const { data, isLoading } = useQuery(cuotasQueryOptions(inscripcionId));
  return (
    <SectionCard
      title="Cuotas"
      description="La condición muestra la situación frente a la tolerancia de pago: al día, en gracia o vencida."
    >
      <DataTable
        rows={data ?? []}
        columns={cuotaColumns}
        loading={isLoading}
        fit="content"
        hideFooter
        emptyMessage="La inscripción no tiene cuotas (propuesta gratuita o sin arancel)."
      />
    </SectionCard>
  );
}

function ComponentesSection({ inscripcion, canManage }: { inscripcion: Inscripcion; canManage: boolean }) {
  const { data: selected, isLoading } = useQuery(inscripcionComponentesQueryOptions(inscripcion.id));
  const { data: ofertas } = useQuery({ ...ofertasQueryOptions(inscripcion.edicionId), enabled: canManage });
  const select = useSelectComponente(inscripcion.id);
  const unselect = useUnselectComponente(inscripcion.id);
  const setResult = useSetComponenteResultado(inscripcion.id);
  const [ofertaId, setOfertaId] = useState('');

  const chosen = new Set((selected ?? []).filter((item) => item.estado !== 'CANCELADA').map((item) => item.ofertaId));
  const available = (ofertas ?? []).filter((oferta) => oferta.activo && !chosen.has(oferta.id));
  const editable = canManage && ['PENDIENTE_PAGO', 'CONFIRMADA'].includes(inscripcion.estado);

  const onError = (error: Error) => notify.error(error.message);

  const columns: GridColDef<InscripcionComponente>[] = [
    { field: 'componente', headerName: 'Componente', flex: 1, minWidth: 180 },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 150,
      renderCell: ({ row }) => <ComponenteEstadoChip estado={row.estado} />,
    },
    { field: 'ordenEspera', headerName: 'Espera', width: 90, valueGetter: (value: number | null) => value ?? '—' },
  ];

  const rowActions = editable
    ? (row: InscripcionComponente): RowAction[] =>
        row.estado === 'CANCELADA'
          ? []
          : [
              ...(row.estado === 'CONFIRMADA' || row.estado === 'INCOMPLETA'
                ? [
                    {
                      label: 'Marcar aprobado',
                      icon: Check,
                      onSelect: () =>
                        setResult.mutate({ seleccionId: row.id, estado: 'APROBADA' }, { onError }),
                    },
                  ]
                : []),
              ...(row.estado === 'CONFIRMADA' || row.estado === 'APROBADA'
                ? [
                    {
                      label: 'Marcar incompleto',
                      icon: X,
                      onSelect: () =>
                        setResult.mutate({ seleccionId: row.id, estado: 'INCOMPLETA' }, { onError }),
                    },
                  ]
                : []),
              {
                label: 'Quitar',
                icon: Trash2,
                tone: 'destructive' as const,
                onSelect: async () => {
                  const confirmed = await ConfirmDialog.call({
                    title: 'Quitar componente',
                    message: `Se quita «${row.componente}» de la inscripción y se libera su lugar.`,
                    confirmLabel: 'Quitar',
                    destructive: true,
                  });
                  if (confirmed) unselect.mutate(row.id, { onError });
                },
              },
            ]
    : undefined;

  return (
    <SectionCard
      title="Componentes elegidos"
      description="Propuesta flexible: el alumno cursa los componentes que elige."
    >
      <Stack spacing={2}>
        <DataTable
          rows={selected ?? []}
          columns={columns}
          rowActions={rowActions}
          loading={isLoading}
          fit="content"
          hideFooter
          emptyMessage="Todavía no eligió componentes."
        />
        {editable && (
          <Stack direction="row" spacing={1}>
            <Select
              value={ofertaId}
              displayEmpty
              onChange={(event) => setOfertaId(event.target.value)}
              sx={{ flex: 1 }}
              inputProps={{ 'aria-label': 'Componente a agregar' }}
            >
              <MenuItem value="">Elegir componente a agregar…</MenuItem>
              {available.map((oferta) => (
                <MenuItem key={oferta.id} value={String(oferta.id)}>
                  {oferta.componente} ({oferta.disponibles} lugares libres)
                </MenuItem>
              ))}
            </Select>
            <Button
              variant="contained"
              startIcon={<Plus size={16} />}
              disabled={ofertaId === '' || select.isPending}
              onClick={() =>
                select.mutate(Number(ofertaId), {
                  onSuccess: () => {
                    setOfertaId('');
                    notify.success('Componente agregado.');
                  },
                  onError,
                })
              }
            >
              Agregar
            </Button>
          </Stack>
        )}
      </Stack>
    </SectionCard>
  );
}

function InscripcionDetail({ inscripcion, onClose }: { inscripcion: Inscripcion; onClose: () => void }) {
  const { role } = useMe();
  const cancel = useCancelInscripcion();
  const canManage = canManageInscripciones(role);

  const onCancel = () =>
    ReasonDialog.call({
      title: 'Cancelar inscripción',
      description: `Se cancela la inscripción de ${inscripcion.alumno}: se libera el lugar y se anulan las cuotas pendientes.`,
      label: 'Motivo de la cancelación',
      submitLabel: 'Cancelar inscripción',
      destructive: true,
      successMessage: 'Inscripción cancelada.',
      run: (motivo) => cancel.mutateAsync({ id: inscripcion.id, motivo }),
    });

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }} useFlexGap>
        <InscripcionEstadoChip estado={inscripcion.estado} />
        {inscripcion.solicitudBeca && <SolicitudBecaEstadoChip estado={inscripcion.solicitudBeca.estado} />}
        {inscripcion.estado === 'CONFIRMADA' && (
          <StateChip
            tone={inscripcion.cursadaHabilitada ? 'success' : 'error'}
            label={inscripcion.cursadaHabilitada ? 'Cursada habilitada' : 'Cursada deshabilitada'}
          />
        )}
      </Stack>

      {canManage && (canCancel(inscripcion) || canClose(inscripcion)) && (
        <Stack direction="row" spacing={1}>
          {canClose(inscripcion) && (
            <Button
              variant="outlined"
              onClick={() => CerrarInscripcionDialog.call({ inscripcionId: inscripcion.id, alumno: inscripcion.alumno })}
            >
              Cerrar inscripción
            </Button>
          )}
          {canCancel(inscripcion) && (
            <Button color="error" variant="outlined" onClick={onCancel}>
              Cancelar inscripción
            </Button>
          )}
        </Stack>
      )}

      {inscripcion.estado === 'CANCELADA' && inscripcion.motivoCierre && (
        <Alert severity="info">Motivo de la cancelación: {inscripcion.motivoCierre}</Alert>
      )}

      <SectionCard title="Datos de la inscripción">
        <FieldList
          items={[
            {
              label: 'Alumno',
              value: (
                <RouterLink to={detailTo(role, 'alumnos')} params={{ id: inscripcion.alumnoId }} underline="hover" onClick={onClose}>
                  {inscripcion.alumno}
                </RouterLink>
              ),
            },
            { label: 'DNI', value: inscripcion.alumnoDni },
            { label: 'Propuesta', value: inscripcion.propuesta },
            {
              label: 'Edición',
              value: (
                <RouterLink to={detailTo(role, 'ediciones')} params={{ id: inscripcion.edicionId }} underline="hover" onClick={onClose}>
                  {inscripcion.edicion}
                </RouterLink>
              ),
            },
            {
              label: 'Período',
              value: `${formatDate(inscripcion.edicionInicio)} – ${formatDate(inscripcion.edicionFin)}`,
            },
            { label: 'Beca', value: inscripcion.beca },
            ...(inscripcion.solicitudBeca
              ? [
                  {
                    label: 'Solicitud de beca',
                    wide: true,
                    value: [
                      inscripcion.solicitudBeca.estado === 'APROBADA'
                        ? `Aprobada · ${descuentoLabel(inscripcion.solicitudBeca) ?? ''}${
                            inscripcion.solicitudBeca.aplicaA
                              ? ` · ${APLICA_A_LABELS[inscripcion.solicitudBeca.aplicaA]}`
                              : ''
                          }`
                        : SOLICITUD_BECA_LABELS[inscripcion.solicitudBeca.estado],
                      inscripcion.solicitudBeca.motivo,
                    ]
                      .filter(Boolean)
                      .join('\n'),
                  },
                ]
              : []),
            { label: 'Inscripción', value: formatDateTime(inscripcion.inscripcionAt) },
            { label: 'Reserva vence', value: inscripcion.reservaVence ? formatDateTime(inscripcion.reservaVence) : null },
            { label: 'Confirmación', value: inscripcion.confirmacionAt ? formatDateTime(inscripcion.confirmacionAt) : null },
            { label: 'Orden en lista de espera', value: inscripcion.ordenEspera },
            { label: 'Cierre', value: inscripcion.cierreAt ? formatDateTime(inscripcion.cierreAt) : null },
            ...(inscripcion.estado !== 'CANCELADA'
              ? [{ label: 'Observación de cierre', value: inscripcion.motivoCierre, wide: true }]
              : []),
          ]}
        />
      </SectionCard>

      {inscripcion.estado !== 'LISTA_ESPERA' && <CuotasSection inscripcionId={inscripcion.id} />}

      {inscripcion.modoInscripcion === 'FLEXIBLE' && canSeeComponentes(role) && (
        <ComponentesSection inscripcion={inscripcion} canManage={canManage} />
      )}
      {inscripcion.modoInscripcion === 'FLEXIBLE' && !canSeeComponentes(role) && (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Propuesta flexible: los componentes elegidos los ve Administración.
        </Typography>
      )}
    </Stack>
  );
}

type Props = { inscripcionId: number | null; onClose: () => void };

/** Drawer con el detalle de una inscripción: datos, cuotas, componentes y acciones. */
export function InscripcionDrawer({ inscripcionId, onClose }: Props) {
  const { data, error } = useQuery({
    ...inscripcionQueryOptions(inscripcionId ?? 0),
    enabled: inscripcionId !== null,
  });

  return (
    <>
      <DetailDrawer
        open={inscripcionId !== null}
        onClose={onClose}
        title="Detalle de la inscripción"
        subtitle={data ? `${data.alumno} · ${data.propuesta}` : undefined}
        width={680}
      >
        {data ? (
          <InscripcionDetail inscripcion={data} onClose={onClose} />
        ) : error ? (
          <Alert severity="error">{error.message}</Alert>
        ) : (
          <LoadingScreen variant="inline" />
        )}
      </DetailDrawer>
      <CerrarInscripcionDialog />
      <ReasonDialog />
    </>
  );
}
