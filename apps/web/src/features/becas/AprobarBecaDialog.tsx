import Box from '@mui/material/Box';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useForm, useStore } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { createCallable } from 'react-call';
import { z } from 'zod';
import type { BecaAplicaA } from '../../api/inscripciones';
import type { SolicitudBeca } from '../../api/becas';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { SectionCard } from '../../components/SectionCard';
import { formatDate, formatMoney } from '../../lib/format';
import { isDecimal, parseDecimal, toId } from '../../lib/forms';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { cuotasQueryOptions } from '../inscripciones/inscripciones.queries';
import { APLICA_A_LABELS } from './becas.format';
import { useApproveSolicitudBeca } from './becas.queries';
import { previewBeca } from './becas.rules';

type Modo = 'porcentaje' | 'monto';

const schema = z
  .object({
    plantillaId: z.string(),
    modo: z.enum(['porcentaje', 'monto']),
    valor: z.string(),
    aplicaA: z.enum(['TODO', 'MATRICULA', 'CUOTAS']),
    observacion: z.string().trim().max(300, 'Máximo 300 caracteres'),
  })
  .superRefine((value, ctx) => {
    if (value.plantillaId !== '') return;
    if (!isDecimal(value.valor) || parseDecimal(value.valor) <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['valor'],
        message:
          value.modo === 'porcentaje'
            ? 'Ingresá un porcentaje mayor a 0 y hasta 100'
            : 'Ingresá un monto mayor a cero',
      });
    } else if (value.modo === 'porcentaje' && parseDecimal(value.valor) > 100) {
      ctx.addIssue({
        code: 'custom',
        path: ['valor'],
        message: 'El porcentaje no puede superar 100',
      });
    }
  });

const APLICA_OPTIONS = (Object.keys(APLICA_A_LABELS) as BecaAplicaA[]).map((value) => ({
  value,
  label: APLICA_A_LABELS[value],
}));

const asNumber = (value: unknown): number | null => (typeof value === 'number' ? value : null);

function Body({
  solicitud,
  open,
  onClose,
}: {
  solicitud: SolicitudBeca;
  open: boolean;
  onClose: (approved: boolean) => void;
}) {
  const approve = useApproveSolicitudBeca();
  const plantillas = useCatalogOptions('becas');
  const cuotas = useQuery(cuotasQueryOptions(solicitud.inscripcionId));

  const form = useForm({
    defaultValues: {
      plantillaId: '',
      modo: 'porcentaje' as Modo,
      valor: '',
      aplicaA: 'TODO' as BecaAplicaA,
      observacion: '',
    },
    validators: { onChange: schema },
    onSubmit: ({ value }) => {
      const parsed = schema.parse(value);
      const criterio = parsed.plantillaId
        ? { becaId: toId(parsed.plantillaId) }
        : parsed.modo === 'porcentaje'
          ? { porcentaje: parseDecimal(parsed.valor) }
          : { monto: parseDecimal(parsed.valor) };
      approve.mutate(
        {
          id: solicitud.id,
          input: {
            ...criterio,
            aplicaA: parsed.aplicaA,
            ...(parsed.observacion ? { observacion: parsed.observacion } : {}),
          },
        },
        {
          onSuccess: () => {
            notify.success('Beca aprobada: se recalcularon las cuotas pendientes.');
            onClose(true);
          },
        },
      );
    },
  });

  const values = useStore(form.store, (state) => state.values);
  const plantilla = plantillas.items.find((item) => String(item.id) === values.plantillaId);

  // Lo que se aplica: la plantilla elegida o el porcentaje/monto escrito.
  const criterio = useMemo(() => {
    if (plantilla) {
      return { porcentaje: asNumber(plantilla.porcentaje), monto: asNumber(plantilla.monto) };
    }
    const number = isDecimal(values.valor) ? parseDecimal(values.valor) : null;
    if (number === null || number <= 0) return null;
    if (values.modo === 'porcentaje') return number > 100 ? null : { porcentaje: number, monto: null };
    return { porcentaje: null, monto: number };
  }, [plantilla, values.valor, values.modo]);

  const preview = useMemo(
    () =>
      criterio && cuotas.data ? previewBeca(cuotas.data, { ...criterio, aplicaA: values.aplicaA }) : null,
    [criterio, cuotas.data, values.aplicaA],
  );

  const resumen = criterio
    ? criterio.porcentaje !== null
      ? `${criterio.porcentaje}% de descuento`
      : `${formatMoney(criterio.monto)} de descuento, repartido entre las partidas alcanzadas`
    : null;

  return (
    <FormModal
      open={open}
      title="Aprobar solicitud de beca"
      submitLabel="Aprobar beca"
      maxWidth="md"
      onClose={() => onClose(false)}
      onSubmit={() => form.handleSubmit()}
      pending={approve.isPending}
      error={approve.error}
    >
      <Typography sx={{ fontSize: 14 }}>
        {solicitud.alumno} · {solicitud.propuesta} · {solicitud.edicion}
      </Typography>

      <form.Field
        name="plantillaId"
        listeners={{
          onChange: ({ value, fieldApi }) => {
            const item = plantillas.items.find((candidate) => String(candidate.id) === value);
            if (!item) return;
            const percentage = asNumber(item.porcentaje);
            fieldApi.form.setFieldValue('modo', percentage !== null ? 'porcentaje' : 'monto');
            fieldApi.form.setFieldValue('valor', String(percentage ?? asNumber(item.monto) ?? ''));
          },
        }}
      >
        {(field) => (
          <FormSelectField
            field={field}
            label="Plantilla del catálogo «Becas y descuentos» (opcional)"
            helperText="Al elegir una plantilla se usa su porcentaje o monto. Dejala vacía para ingresar el descuento a mano."
            options={[{ value: '', label: 'Sin plantilla: ingreso el descuento' }, ...plantillas.options]}
          />
        )}
      </form.Field>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '220px 1fr' }, alignItems: 'start' }}>
        <form.Field name="modo">
          {(field) => (
            <Box>
              <Typography sx={{ mb: 0.5, fontSize: 13, fontWeight: 500 }}>Tipo de descuento</Typography>
              <ToggleButtonGroup
                exclusive
                fullWidth
                size="small"
                disabled={plantilla !== undefined}
                value={field.state.value}
                onChange={(_event, next: Modo | null) => next && field.handleChange(next)}
                aria-label="Tipo de descuento"
              >
                <ToggleButton value="porcentaje">Porcentaje</ToggleButton>
                <ToggleButton value="monto">Monto fijo</ToggleButton>
              </ToggleButtonGroup>
            </Box>
          )}
        </form.Field>
        <form.Field name="valor">
          {(field) => (
            <FormTextField
              field={field}
              label={values.modo === 'porcentaje' ? 'Porcentaje de descuento (%)' : 'Monto de descuento ($)'}
              required
              disabled={plantilla !== undefined}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            />
          )}
        </form.Field>
      </Box>

      <form.Field name="aplicaA">
        {(field) => (
          <FormSelectField
            field={field}
            label="Aplica a"
            required
            options={APLICA_OPTIONS}
            helperText="Se recalculan las cuotas que siguen pendientes y están alcanzadas."
          />
        )}
      </form.Field>
      <form.Field name="observacion">
        {(field) => <FormTextField field={field} label="Observación (opcional)" multiline rows={2} />}
      </form.Field>

      <SectionCard title="Vista previa" description={resumen ?? 'Indicá el descuento para ver cómo quedan las cuotas.'}>
        {solicitud.inscripcionEstado === 'LISTA_ESPERA' ? (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            El alumno está en lista de espera y todavía no tiene cuotas: el descuento se aplica al armar
            su plan de pagos cuando obtenga un lugar.
          </Typography>
        ) : cuotas.isLoading ? (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Cargando cuotas…</Typography>
        ) : !preview ? null : preview.length === 0 ? (
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            No hay cuotas pendientes para recalcular.
          </Typography>
        ) : (
          <>
            <Table size="small" aria-label="Vista previa de las cuotas">
              <TableHead>
                <TableRow>
                  <TableCell>Concepto</TableCell>
                  <TableCell>Vencimiento</TableCell>
                  <TableCell align="right">Importe actual</TableCell>
                  <TableCell align="right">Con beca</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {preview.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>{row.concepto}</TableCell>
                    <TableCell>{formatDate(row.vencimiento)}</TableCell>
                    <TableCell align="right">{formatMoney(row.actual)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: row.alcanzada ? 600 : 400 }}>
                      {row.alcanzada ? formatMoney(row.nuevo) : 'Sin cambios'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Typography sx={{ mt: 1, fontSize: 12, color: 'text.secondary' }}>
              Estimación: el cálculo definitivo lo hace el sistema al aprobar. Una cuota que queda en $ 0
              se anula; si no queda nada por pagar, la inscripción se confirma.
            </Typography>
          </>
        )}
      </SectionCard>
    </FormModal>
  );
}

/**
 * Aprueba una solicitud de beca con descuento parametrizable: `AprobarBecaDialog.call({ solicitud })`
 * resuelve `true` si se aprobó.
 */
export const AprobarBecaDialog = createCallable<{ solicitud: SolicitudBeca }, boolean>(
  ({ call, solicitud }) => (
    <Body solicitud={solicitud} open={!call.ended} onClose={(approved) => call.end(approved)} />
  ),
  EXIT_ANIMATION_MS,
);
