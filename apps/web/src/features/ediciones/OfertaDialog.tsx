import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { createCallable } from 'react-call';
import type { Oferta } from '../../api/ediciones';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormCheckboxField, FormDateField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull, toId } from '../../lib/forms';
import { componentesQueryOptions } from '../propuestas/propuestas.queries';
import { useCreateOferta, useUpdateOferta } from './ediciones.queries';
import { ofertaSchema } from './ediciones.schema';

type Props = {
  edicionId: number;
  propuestaId: number;
  oferta?: Oferta;
  /** Componentes que ya tienen oferta en la edición (no se vuelven a ofrecer). */
  offeredComponentIds: number[];
};

function Body({
  edicionId,
  propuestaId,
  oferta,
  offeredComponentIds,
  open,
  onClose,
}: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateOferta(edicionId);
  const update = useUpdateOferta(edicionId);
  const componentes = useQuery(componentesQueryOptions(propuestaId));
  const mutation = oferta ? update : create;

  const form = useForm({
    defaultValues: {
      componenteId: oferta ? String(oferta.componenteId) : '',
      inicio: oferta?.inicio ?? '',
      fin: oferta?.fin ?? '',
      cupoMaximo: oferta ? String(oferta.cupoMaximo) : '',
      listaEspera: oferta?.listaEspera ?? true,
      requisitos: oferta?.requisitos ?? '',
      activo: oferta?.activo ?? true,
    },
    validators: { onChange: ofertaSchema },
    onSubmit: ({ value }) => {
      const parsed = ofertaSchema.parse(value);
      const fields = {
        inicio: emptyToNull(parsed.inicio),
        fin: emptyToNull(parsed.fin),
        cupoMaximo: Number(parsed.cupoMaximo),
        listaEspera: parsed.listaEspera,
        requisitos: emptyToNull(parsed.requisitos),
        activo: parsed.activo,
      };
      const done = {
        onSuccess: () => {
          notify.success(oferta ? 'Oferta actualizada.' : 'Componente ofrecido en la edición.');
          onClose();
        },
      };
      if (oferta) update.mutate({ ofertaId: oferta.id, input: fields }, done);
      else create.mutate({ ...fields, componenteId: toId(parsed.componenteId) }, done);
    },
  });

  const componenteOptions = (componentes.data ?? [])
    .filter((item) => item.activo && !offeredComponentIds.includes(item.id))
    .map((item) => ({ value: String(item.id), label: item.nombre }));

  return (
    <FormModal
      open={open}
      title={oferta ? `Editar oferta: ${oferta.componente}` : 'Ofrecer componente'}
      submitLabel={oferta ? 'Guardar' : 'Ofrecer componente'}
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      {!oferta && (
        <form.Field name="componenteId">
          {(field) => (
            <FormSelectField
              field={field}
              label="Componente"
              required
              options={componenteOptions}
              helperText={componenteOptions.length === 0 ? 'No quedan componentes activos por ofrecer.' : undefined}
            />
          )}
        </form.Field>
      )}
      <FieldRow>
        <form.Field name="inicio">
          {(field) => <FormDateField field={field} label="Inicio (opcional)" />}
        </form.Field>
        <form.Field name="fin">{(field) => <FormDateField field={field} label="Fin (opcional)" />}</form.Field>
        <form.Field name="cupoMaximo">
          {(field) => (
            <FormTextField
              field={field}
              label="Cupo propio"
              required
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          )}
        </form.Field>
      </FieldRow>
      <form.Field name="requisitos">
        {(field) => <FormTextField field={field} label="Requisitos" multiline rows={2} />}
      </form.Field>
      <FieldRow>
        <form.Field name="listaEspera">
          {(field) => <FormCheckboxField field={field} label="Admite lista de espera" />}
        </form.Field>
        <form.Field name="activo">
          {(field) => <FormCheckboxField field={field} label="Oferta activa" />}
        </form.Field>
      </FieldRow>
    </FormModal>
  );
}

/** Oferta de un componente dentro de una edición (propuestas flexibles), con cupo propio. */
export const OfertaDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
