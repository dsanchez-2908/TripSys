import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { createCallable } from 'react-call';
import { ApiError } from '../../api/http';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormTextField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { useSolicitarBeca } from './alumno.queries';
import { becaSchema } from './beca.schema';
import type { BecaTarget } from './portal-alumno.rules';

type SolicitarBecaProps = {
  propuesta: string;
  edicion: string;
  requisitos: string;
  target: BecaTarget;
};

type SolicitarBecaResult = 'enviada' | 'perfil-incompleto' | 'cancelada';

/**
 * Modal «Solicitar beca»: requisitos, descripción y envío. Resuelve cómo terminó; el flujo
 * (`useSolicitarBecaFlow`) decide a dónde llevar al alumno. Su Root se monta una vez por pantalla.
 */
export const SolicitarBecaDialog = createCallable<SolicitarBecaProps, SolicitarBecaResult>(
  ({ call, propuesta, edicion, requisitos, target }) => {
    const solicitar = useSolicitarBeca();

    const form = useForm({
      defaultValues: { descripcion: '' },
      validators: { onChange: becaSchema },
      onSubmit: ({ value }) => {
        solicitar.mutate(
          { target, descripcion: becaSchema.parse(value).descripcion },
          {
            onSuccess: () => call.end('enviada'),
            onError: (error) => {
              if (error instanceof ApiError && error.code === 'PERFIL_INCOMPLETO') {
                call.end('perfil-incompleto');
              }
            },
          },
        );
      },
    });

    return (
      <FormModal
        open={!call.ended}
        title="Solicitar beca"
        onClose={() => call.end('cancelada')}
        onSubmit={() => form.handleSubmit()}
        submitLabel="Solicitar"
        pending={solicitar.isPending}
        error={
          solicitar.error instanceof ApiError && solicitar.error.code === 'PERFIL_INCOMPLETO'
            ? null
            : solicitar.error
        }
      >
        <Box>
          <Typography sx={{ fontWeight: 600 }}>{propuesta}</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{edicion}</Typography>
        </Box>
        <Box>
          <Typography variant="h4" sx={{ mb: 0.5, fontSize: 14 }}>
            Requisitos de la beca
          </Typography>
          <Typography sx={{ whiteSpace: 'pre-line', fontSize: 14 }}>{requisitos}</Typography>
        </Box>
        <form.Field name="descripcion">
          {(field) => (
            <FormTextField
              field={field}
              label="Contanos por qué cumplís los requisitos"
              required
              multiline
              rows={4}
              autoFocus
            />
          )}
        </form.Field>
        <Alert severity="info" icon={false}>
          Al solicitar la beca reservamos tu vacante (o te anotamos en lista de espera) mientras
          evaluamos tu pedido. Mientras tanto no podés informar pagos.
        </Alert>
      </FormModal>
    );
  },
  EXIT_ANIMATION_MS,
);

/** Abre el modal y, según cómo termine, avisa o lleva al legajo si falta completar el perfil. */
export function useSolicitarBecaFlow() {
  const navigate = useNavigate();

  /** Devuelve `true` si la solicitud se envió. */
  async function run(props: SolicitarBecaProps): Promise<boolean> {
    const result = await SolicitarBecaDialog.call(props);
    if (result === 'enviada') {
      notify.success('Pedimos la beca. Tu vacante queda reservada mientras evaluamos tu solicitud.');
      return true;
    }
    if (result === 'perfil-incompleto') {
      notify.warning('Completá tu perfil académico y laboral para poder solicitar la beca.');
      await navigate({ to: '/alumno/legajo', search: { tab: 'perfil' } });
    }
    return false;
  }

  return { run };
}
