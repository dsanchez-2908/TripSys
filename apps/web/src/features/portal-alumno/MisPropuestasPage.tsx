import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { CalendarDays } from 'lucide-react';
import type { MiInscripcion, SeleccionComponente } from '../../api/portal-alumno';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LinkButton } from '../../components/LinkButton';
import { EmptyState } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import {
  misInscripcionesQueryOptions,
  propuestaQueryOptions,
  useRemoveComponente,
  useSelectComponente,
} from './alumno.queries';
import { BecaAviso, BecaChip } from './BecaEstado';
import { SolicitarBecaDialog, useSolicitarBecaFlow } from './beca-flow';
import { ImporteConBeca } from './ImporteConBeca';
import {
  becaPendiente,
  COMPONENTE_BADGES,
  cuotaBadge,
  cursadaMotivo,
  INSCRIPCION_BADGES,
  puedeSolicitarBeca,
} from './portal-alumno.rules';

const VIGENTES = ['PENDIENTE_PAGO', 'CONFIRMADA'];

function EstadoInscripcion({ inscripcion }: { inscripcion: MiInscripcion }) {
  const badge = INSCRIPCION_BADGES[inscripcion.estado];
  const label =
    inscripcion.estado === 'LISTA_ESPERA' && inscripcion.ordenEspera
      ? `${badge.label} · posición ${inscripcion.ordenEspera}`
      : badge.label;
  return <StateChip tone={badge.tone} label={label} />;
}

function CuotasList({ inscripcion }: { inscripcion: MiInscripcion }) {
  // Las anuladas solo se muestran cuando las cubrió una beca.
  const cuotas = inscripcion.cuotas.filter(
    (cuota) => cuota.estado !== 'ANULADA' || cuota.importeOriginal !== null,
  );
  if (cuotas.length === 0) return null;
  const bloqueada = becaPendiente(inscripcion);

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 1, fontSize: 14 }}>
        Cuotas
      </Typography>
      <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
        {cuotas.map((cuota) => (
          <Stack
            key={cuota.id}
            direction={{ xs: 'column', sm: 'row' }}
            spacing={{ xs: 0.75, sm: 2 }}
            sx={{ py: 1, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 500 }}>
                {cuota.concepto} ·{' '}
                {cuota.estado === 'ANULADA' ? (
                  <s>{formatMoney(cuota.importeOriginal)}</s>
                ) : (
                  <ImporteConBeca importe={cuota.importe} importeOriginal={cuota.importeOriginal} />
                )}
              </Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                Vence {formatDate(cuota.vencimiento)}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <StateChip {...cuotaBadge(cuota)} />
              {cuota.estado === 'PENDIENTE' && !bloqueada && (
                <LinkButton
                  to="/alumno/pagos"
                  search={{ cuota: cuota.id }}
                  size="small"
                  variant="outlined"
                >
                  Informar pago
                </LinkButton>
              )}
            </Stack>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

function Componentes({ inscripcion }: { inscripcion: MiInscripcion }) {
  const select = useSelectComponente();
  const remove = useRemoveComponente();
  const detalle = useQuery({
    ...propuestaQueryOptions(inscripcion.edicionId),
    enabled: VIGENTES.includes(inscripcion.estado),
  });

  const activas = inscripcion.componentes.filter((item) => item.estado !== 'CANCELADA');
  const taken = new Set(activas.map((item) => item.ofertaId));
  const disponibles = (detalle.data?.componentes ?? []).filter((oferta) => !taken.has(oferta.id));
  const editable = VIGENTES.includes(inscripcion.estado);

  async function quitar(seleccion: SeleccionComponente) {
    const ok = await ConfirmDialog.call({
      title: 'Quitar componente',
      message: `¿Querés quitar «${seleccion.componente}» de tu inscripción?`,
      confirmLabel: 'Quitar',
      destructive: true,
    });
    if (!ok) return;
    remove.mutate(
      { inscripcionId: inscripcion.id, seleccionId: seleccion.id },
      {
        onSuccess: () => notify.success('Componente quitado.'),
        onError: (error) => notify.error(error.message),
      },
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 1, fontSize: 14 }}>
        Componentes elegidos
      </Typography>
      {activas.length === 0 ? (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          Todavía no elegiste ningún componente.
        </Typography>
      ) : (
        <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
          {activas.map((seleccion) => {
            const badge = COMPONENTE_BADGES[seleccion.estado];
            const label =
              seleccion.estado === 'LISTA_ESPERA' && seleccion.ordenEspera
                ? `${badge.label} · posición ${seleccion.ordenEspera}`
                : badge.label;
            return (
              <Stack
                key={seleccion.id}
                direction="row"
                spacing={1.5}
                sx={{ py: 1, alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{seleccion.componente}</Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <StateChip tone={badge.tone} label={label} />
                  {editable && ['CONFIRMADA', 'LISTA_ESPERA'].includes(seleccion.estado) && (
                    <Button
                      size="small"
                      color="inherit"
                      disabled={remove.isPending}
                      onClick={() => quitar(seleccion)}
                    >
                      Quitar
                    </Button>
                  )}
                </Stack>
              </Stack>
            );
          })}
        </Stack>
      )}

      {editable && disponibles.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="h4" sx={{ mb: 1, fontSize: 14 }}>
            Componentes disponibles
          </Typography>
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
            {disponibles.map((oferta) => {
              const hayCupo = oferta.cupo === 'DISPONIBLE';
              const canJoin = hayCupo || oferta.listaEspera;
              return (
                <Stack
                  key={oferta.id}
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1}
                  sx={{ py: 1, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{oferta.componente}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                      {hayCupo
                        ? 'Lugares disponibles'
                        : oferta.listaEspera
                          ? 'Sin cupo disponible: podés anotarte en la lista de espera'
                          : 'Sin cupo disponible'}
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant={hayCupo ? 'contained' : 'outlined'}
                    disabled={!canJoin || select.isPending}
                    onClick={() =>
                      select.mutate(
                        { inscripcionId: inscripcion.id, ofertaId: oferta.id },
                        {
                          onSuccess: (items) => {
                            const chosen = items.find((item) => item.ofertaId === oferta.id);
                            notify.success(
                              chosen?.estado === 'LISTA_ESPERA'
                                ? 'Quedaste en la lista de espera del componente.'
                                : 'Componente elegido.',
                            );
                          },
                          onError: (error) => notify.error(error.message),
                        },
                      )
                    }
                  >
                    {hayCupo ? 'Elegir' : 'Lista de espera'}
                  </Button>
                </Stack>
              );
            })}
          </Stack>
        </Box>
      )}
      {editable && detalle.isError && (
        <Typography sx={{ mt: 1, fontSize: 12, color: 'text.secondary' }}>
          No se pudo cargar la oferta de componentes: {detalle.error.message}
        </Typography>
      )}
    </Box>
  );
}

function InscripcionCard({ inscripcion }: { inscripcion: MiInscripcion }) {
  const navigate = useNavigate();
  const { run: runBeca } = useSolicitarBecaFlow();
  const vencida = inscripcion.cuotas.some((cuota) => cuota.condicion === 'VENCIDA');
  const motivo = cursadaMotivo(inscripcion.estado, inscripcion.cursadaHabilitada, vencida);
  const flexible = inscripcion.modoInscripcion === 'FLEXIBLE';
  const hasCuotasPendientes = inscripcion.cuotas.some((cuota) => cuota.estado === 'PENDIENTE');
  const bloqueada = becaPendiente(inscripcion);
  const puedeBeca = puedeSolicitarBeca(inscripcion);
  const detalle = useQuery({
    ...propuestaQueryOptions(inscripcion.edicionId),
    enabled: puedeBeca,
  });
  const requisitosBeca = puedeBeca ? (detalle.data?.requisitosBeca ?? null) : null;

  function solicitarBeca() {
    if (!requisitosBeca) return;
    void runBeca({
      propuesta: inscripcion.propuesta,
      edicion: inscripcion.edicion,
      requisitos: requisitosBeca,
      target: { inscripcionId: inscripcion.id },
    });
  }

  return (
    <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
      <Stack spacing={2}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1}
          sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-start' } }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h3" sx={{ fontSize: 16 }}>
              {inscripcion.propuesta}
            </Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{inscripcion.edicion}</Typography>
            <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, alignItems: 'center', color: 'text.secondary' }}>
              <CalendarDays size={14} aria-hidden />
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {formatDate(inscripcion.edicionInicio)} al {formatDate(inscripcion.edicionFin)}
              </Typography>
            </Stack>
          </Box>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
            <EstadoInscripcion inscripcion={inscripcion} />
            <BecaChip inscripcion={inscripcion} />
            {inscripcion.estado === 'CONFIRMADA' && (
              <StateChip
                tone={inscripcion.cursadaHabilitada ? 'success' : 'error'}
                label={inscripcion.cursadaHabilitada ? 'Cursada habilitada' : 'Cursada deshabilitada'}
              />
            )}
          </Stack>
        </Stack>

        {inscripcion.estado === 'PENDIENTE_PAGO' && !bloqueada && (
          <Alert
            severity="warning"
            action={
              hasCuotasPendientes && (
                <Button
                  color="inherit"
                  size="small"
                  onClick={() =>
                    navigate({ to: '/alumno/pagos', search: { inscripcion: inscripcion.id } })
                  }
                >
                  Informar pago
                </Button>
              )
            }
          >
            Tu lugar está reservado
            {inscripcion.reservaVence
              ? ` hasta el ${formatDate(inscripcion.reservaVence)}`
              : ''}
            . Informá tu pago para confirmar la inscripción.
          </Alert>
        )}
        {inscripcion.estado === 'LISTA_ESPERA' && (
          <Alert severity="info">
            Sin cupo disponible: estás en lista de espera
            {inscripcion.ordenEspera ? ` (posición ${inscripcion.ordenEspera})` : ''}. Si se libera un
            lugar, tu inscripción avanza automáticamente.
          </Alert>
        )}
        <BecaAviso inscripcion={inscripcion} />
        {requisitosBeca && (
          <Box>
            <Button size="small" variant="outlined" onClick={solicitarBeca}>
              Solicitar beca
            </Button>
          </Box>
        )}
        {motivo && <Alert severity="error">{motivo}</Alert>}
        {inscripcion.motivoCierre && ['CANCELADA', 'INCOMPLETA', 'FINALIZADA'].includes(inscripcion.estado) && (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            Motivo: {inscripcion.motivoCierre}
          </Typography>
        )}

        <CuotasList inscripcion={inscripcion} />
        {flexible && inscripcion.estado !== 'CANCELADA' && inscripcion.estado !== 'LISTA_ESPERA' && (
          <Componentes inscripcion={inscripcion} />
        )}
      </Stack>
    </Paper>
  );
}

/** Inscripciones propias con su estado, cuotas, habilitación de cursada y elección de componentes. */
export function MisPropuestasPage() {
  const { data: inscripciones } = useSuspenseQuery(misInscripcionesQueryOptions);

  if (inscripciones.length === 0) {
    return (
      <Paper>
        <EmptyState>
          Todavía no te inscribiste en ninguna propuesta.
          <Box sx={{ mt: 2 }}>
            <LinkButton to="/alumno/propuestas" variant="contained">
              Ver propuestas
            </LinkButton>
          </Box>
        </EmptyState>
      </Paper>
    );
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 960, width: '100%' }}>
      {inscripciones.map((inscripcion) => (
        <InscripcionCard key={inscripcion.id} inscripcion={inscripcion} />
      ))}
      <SolicitarBecaDialog />
    </Stack>
  );
}
