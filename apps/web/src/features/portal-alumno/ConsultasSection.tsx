import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { Fragment } from 'react';
import type { ConsultaAlumno, ConsultasModo } from '../../api/portal-alumno';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { FormTextField } from '../../components/form/FormFields';
import { LoadingScreen } from '../../components/LoadingScreen';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { consultasQueryOptions, useCreateConsulta } from './alumno.queries';
import { consultaSchema } from './consulta.schema';
import {
  CONSULTAS_AVISO,
  CONSULTAS_VACIO,
  consultaBadge,
  mostrarConsultas,
  puedeConsultar,
} from './portal-alumno.rules';

const TITLE = 'Consultas sobre esta propuesta';

/**
 * Consultas del alumno sobre una edición. Carga por su cuenta (no bloquea el detalle) y, si el modo
 * está deshabilitado y no hay consultas propias, no muestra nada.
 */
export function ConsultasSection({ edicionId, modo }: { edicionId: number; modo: ConsultasModo }) {
  const { data, error, isPending, refetch } = useQuery(consultasQueryOptions(edicionId));

  if (isPending) {
    return puedeConsultar(modo) ? (
      <Section title={TITLE}>
        <LoadingScreen variant="inline" />
      </Section>
    ) : null;
  }

  if (error) {
    return puedeConsultar(modo) ? (
      <Section title={TITLE}>
        <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
          <ApiErrorAlert error={error} />
          <Button variant="outlined" color="inherit" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </Stack>
      </Section>
    ) : null;
  }

  if (!mostrarConsultas(data.modo, data.consultas.length)) return null;

  const aviso = CONSULTAS_AVISO[data.modo];
  const consultas = [...data.consultas].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Section title={TITLE}>
      <Stack spacing={2}>
        {aviso && (
          <Alert severity="info" icon={false}>
            {aviso}
          </Alert>
        )}
        {puedeConsultar(data.modo) ? (
          <ConsultaForm edicionId={edicionId} />
        ) : (
          <Alert severity="info" icon={false}>
            Las consultas de esta propuesta están deshabilitadas. Podés ver las que hiciste antes.
          </Alert>
        )}
        {consultas.length === 0 ? (
          <EmptyState>{CONSULTAS_VACIO[data.modo]}</EmptyState>
        ) : (
          <Stack component="ul" divider={<Divider component="li" />} sx={{ m: 0, p: 0, listStyle: 'none' }}>
            {consultas.map((consulta) => (
              <Fragment key={consulta.id}>
                <ConsultaItem consulta={consulta} />
              </Fragment>
            ))}
          </Stack>
        )}
      </Stack>
    </Section>
  );
}

function ConsultaForm({ edicionId }: { edicionId: number }) {
  const crear = useCreateConsulta(edicionId);

  const form = useForm({
    defaultValues: { pregunta: '' },
    validators: { onChange: consultaSchema },
    onSubmit: ({ value }) => {
      crear.mutate(consultaSchema.parse(value).pregunta, {
        onSuccess: () => {
          form.reset();
          notify.success('Enviamos tu consulta. Te avisamos por mail cuando la respondan.');
        },
      });
    },
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <Stack spacing={1.5}>
        <form.Field name="pregunta">
          {(field) => (
            <FormTextField
              field={field}
              label="Escribí tu consulta"
              multiline
              rows={3}
              disabled={crear.isPending}
              helperText={`${field.state.value.length} / 2000`}
            />
          )}
        </form.Field>
        <ApiErrorAlert error={crear.error} />
        <Box>
          <Button type="submit" variant="contained" disabled={crear.isPending}>
            {crear.isPending ? 'Enviando…' : 'Enviar consulta'}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}

function ConsultaItem({ consulta }: { consulta: ConsultaAlumno }) {
  const badge = consultaBadge(consulta);

  return (
    <Stack component="li" spacing={1} sx={{ py: 1.5 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
          {formatDate(consulta.createdAt)}
        </Typography>
        {consulta.esMia ? (
          <StateChip tone="info" label="Tu consulta" />
        ) : (
          consulta.autor && (
            <Typography sx={{ fontSize: 12, fontWeight: 600, color: 'text.secondary' }}>
              {consulta.autor}
            </Typography>
          )
        )}
        {badge && <StateChip tone={badge.tone} label={badge.label} />}
      </Stack>
      <Typography sx={{ whiteSpace: 'pre-line', fontWeight: 500 }}>{consulta.pregunta}</Typography>
      {consulta.respuesta && (
        <Box
          sx={{
            pl: 1.5,
            borderLeft: 3,
            borderColor: 'primary.main',
          }}
        >
          <Typography sx={{ mb: 0.25, fontSize: 12, color: 'text.secondary' }}>
            Respuesta{consulta.respondidaAt ? ` · ${formatDate(consulta.respondidaAt)}` : ''}
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line' }}>{consulta.respuesta}</Typography>
        </Box>
      )}
    </Stack>
  );
}
