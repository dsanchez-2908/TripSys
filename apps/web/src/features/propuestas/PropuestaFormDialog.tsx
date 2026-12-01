import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { ConsultasModo, Propuesta } from '../../api/propuestas';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormCheckboxField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull, toId } from '../../lib/forms';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { CONSULTAS_AYUDA, CONSULTAS_OPTIONS, MODO_LABELS } from './propuestas.rules';
import { useCreatePropuesta, useUpdatePropuesta } from './propuestas.queries';
import { propuestaSchema } from './propuestas.schema';

type Props = { propuesta?: Propuesta };

function Body({ propuesta, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreatePropuesta();
  const update = useUpdatePropuesta(propuesta?.id ?? 0);
  const tipos = useCatalogOptions('tipos-propuesta');
  const modalidades = useCatalogOptions('modalidades');
  const duraciones = useCatalogOptions('duraciones');
  const mutation = propuesta ? update : create;

  const form = useForm({
    defaultValues: {
      codigo: propuesta?.codigo ?? '',
      nombre: propuesta?.nombre ?? '',
      descripcion: propuesta?.descripcion ?? '',
      tipoId: propuesta ? String(propuesta.tipoId) : '',
      modalidadId: propuesta ? String(propuesta.modalidadId) : '',
      duracionId: propuesta ? String(propuesta.duracionId) : '',
      modoInscripcion: (propuesta?.modoInscripcion ?? 'CERRADA') as 'CERRADA' | 'FLEXIBLE',
      requiereAsistencia: propuesta?.requiereAsistencia ?? true,
      requisitos: propuesta?.requisitos ?? '',
      requisitosBeca: propuesta?.requisitosBeca ?? '',
      consultas: (propuesta?.consultas ?? 'DESHABILITADAS') as ConsultasModo,
      activa: propuesta?.activa ?? true,
    },
    validators: { onChange: propuestaSchema },
    onSubmit: ({ value }) => {
      const input = propuestaSchema.parse(value);
      const payload = {
        ...input,
        tipoId: toId(input.tipoId),
        modalidadId: toId(input.modalidadId),
        duracionId: toId(input.duracionId),
        descripcion: emptyToNull(input.descripcion),
        requisitos: emptyToNull(input.requisitos),
        requisitosBeca: emptyToNull(input.requisitosBeca),
      };
      mutation.mutate(payload, {
        onSuccess: () => {
          notify.success(propuesta ? 'Propuesta actualizada.' : 'Propuesta creada.');
          onClose();
        },
      });
    },
  });

  return (
    <FormModal
      open={open}
      title={propuesta ? 'Editar propuesta' : 'Nueva propuesta'}
      submitLabel={propuesta ? 'Guardar' : 'Crear propuesta'}
      maxWidth="md"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <FieldRow>
        <form.Field name="codigo">
          {(field) => <FormTextField field={field} label="Código" required autoFocus />}
        </form.Field>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required />}
        </form.Field>
      </FieldRow>
      <form.Field name="descripcion">
        {(field) => <FormTextField field={field} label="Descripción" multiline rows={3} />}
      </form.Field>
      <FieldRow>
        <form.Field name="tipoId">
          {(field) => <FormSelectField field={field} label="Tipo" required options={tipos.options} />}
        </form.Field>
        <form.Field name="modalidadId">
          {(field) => <FormSelectField field={field} label="Modalidad" required options={modalidades.options} />}
        </form.Field>
        <form.Field name="duracionId">
          {(field) => <FormSelectField field={field} label="Duración" required options={duraciones.options} />}
        </form.Field>
      </FieldRow>
      <form.Field name="modoInscripcion">
        {(field) => (
          <FormSelectField
            field={field}
            label="Modo de inscripción"
            required
            options={(Object.keys(MODO_LABELS) as (keyof typeof MODO_LABELS)[]).map((modo) => ({
              value: modo,
              label: MODO_LABELS[modo],
            }))}
            helperText="Cerrada: el alumno cursa todo. Flexible: elige componentes dentro de cada edición."
          />
        )}
      </form.Field>
      <form.Field name="requisitos">
        {(field) => <FormTextField field={field} label="Requisitos" multiline rows={2} />}
      </form.Field>
      <form.Field name="requisitosBeca">
        {(field) => (
          <FormTextField
            field={field}
            label="Requisitos de beca"
            multiline
            rows={3}
            helperText="Si lo completás, los alumnos ven el botón “Solicitar beca” con estos requisitos. Dejalo vacío si no ofrece becas. El de la edición reemplaza al de la propuesta."
          />
        )}
      </form.Field>
      <form.Field name="consultas">
        {(field) => (
          <FormSelectField
            field={field}
            label="Consultas de los alumnos"
            required
            options={CONSULTAS_OPTIONS}
            helperText={CONSULTAS_AYUDA}
          />
        )}
      </form.Field>
      <Typography component="div" sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <form.Field name="requiereAsistencia">
          {(field) => <FormCheckboxField field={field} label="Requiere tomar asistencia" />}
        </form.Field>
        <form.Field name="activa">
          {(field) => <FormCheckboxField field={field} label="Propuesta activa" />}
        </form.Field>
      </Typography>
    </FormModal>
  );
}

/** Alta (sin `propuesta`) o edición de una propuesta. */
export const PropuestaFormDialog = createCallable<Props, void>(({ call, propuesta }) => (
  <Body propuesta={propuesta} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
