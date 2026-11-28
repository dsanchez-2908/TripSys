import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { createCallable } from 'react-call';
import type { Edicion } from '../../api/ediciones';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormCheckboxField, FormDateField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull, toId } from '../../lib/forms';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { propuestasQueryOptions } from '../propuestas/propuestas.queries';
import { useCreateEdicion, useUpdateEdicion } from './ediciones.queries';
import { edicionSchema } from './ediciones.schema';

type Props = { edicion?: Edicion; propuestaId?: number };

function Body({ edicion, propuestaId, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateEdicion();
  const update = useUpdateEdicion(edicion?.id ?? 0);
  const propuestas = useQuery(propuestasQueryOptions);
  const modalidades = useCatalogOptions('modalidades');
  const mutation = edicion ? update : create;

  const form = useForm({
    defaultValues: {
      propuestaId: edicion ? String(edicion.propuestaId) : propuestaId ? String(propuestaId) : '',
      nombre: edicion?.nombre ?? '',
      inicio: edicion?.inicio ?? '',
      fin: edicion?.fin ?? '',
      modalidadId: edicion ? String(edicion.modalidadId) : '',
      cupoMaximo: edicion ? String(edicion.cupoMaximo) : '',
      listaEspera: edicion?.listaEspera ?? true,
      inscripcionDesde: edicion?.inscripcionDesde ?? '',
      inscripcionHasta: edicion?.inscripcionHasta ?? '',
      requisitos: edicion?.requisitos ?? '',
      requisitosBeca: edicion?.requisitosBeca ?? '',
    },
    validators: { onChange: edicionSchema },
    onSubmit: ({ value }) => {
      const parsed = edicionSchema.parse(value);
      const fields = {
        nombre: parsed.nombre,
        inicio: parsed.inicio,
        fin: parsed.fin,
        modalidadId: toId(parsed.modalidadId),
        cupoMaximo: Number(parsed.cupoMaximo),
        listaEspera: parsed.listaEspera,
        inscripcionDesde: parsed.inscripcionDesde,
        inscripcionHasta: parsed.inscripcionHasta,
        requisitos: emptyToNull(parsed.requisitos),
        requisitosBeca: emptyToNull(parsed.requisitosBeca),
      };
      const done = {
        onSuccess: () => {
          notify.success(edicion ? 'Edición actualizada.' : 'Edición creada en borrador.');
          onClose();
        },
      };
      if (edicion) update.mutate(fields, done);
      else create.mutate({ ...fields, propuestaId: toId(parsed.propuestaId) }, done);
    },
  });

  const propuestaOptions = (propuestas.data ?? [])
    .filter((item) => item.activa || String(item.id) === String(edicion?.propuestaId ?? propuestaId))
    .map((item) => ({ value: String(item.id), label: `${item.codigo} · ${item.nombre}` }));

  return (
    <FormModal
      open={open}
      title={edicion ? 'Editar edición' : 'Nueva edición'}
      submitLabel={edicion ? 'Guardar' : 'Crear edición'}
      maxWidth="md"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <FieldRow>
        <form.Field name="propuestaId">
          {(field) => (
            <FormSelectField
              field={field}
              label="Propuesta"
              required
              disabled={edicion !== undefined || propuestaId !== undefined}
              options={propuestaOptions}
            />
          )}
        </form.Field>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre de la edición" required autoFocus />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="inicio">
          {(field) => <FormDateField field={field} label="Inicio" required />}
        </form.Field>
        <form.Field name="fin">{(field) => <FormDateField field={field} label="Fin" required />}</form.Field>
        <form.Field name="modalidadId">
          {(field) => <FormSelectField field={field} label="Modalidad" required options={modalidades.options} />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="inscripcionDesde">
          {(field) => <FormDateField field={field} label="Apertura de inscripción" required />}
        </form.Field>
        <form.Field name="inscripcionHasta">
          {(field) => <FormDateField field={field} label="Cierre de inscripción" required />}
        </form.Field>
        <form.Field name="cupoMaximo">
          {(field) => (
            <FormTextField
              field={field}
              label="Cupo máximo"
              required
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          )}
        </form.Field>
      </FieldRow>
      <form.Field name="listaEspera">
        {(field) => (
          <FormCheckboxField
            field={field}
            label="Admite lista de espera"
            helperText="Sin lugares libres, los nuevos inscriptos quedan en espera por orden de llegada."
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
    </FormModal>
  );
}

/** Alta (con `propuestaId` opcional) o edición de una edición. */
export const EdicionFormDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
