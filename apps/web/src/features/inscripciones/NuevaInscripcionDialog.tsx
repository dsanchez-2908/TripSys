import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { createCallable } from 'react-call';
import { z } from 'zod';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormAutocompleteField } from '../../components/form/FormAutocompleteField';
import { FormSelectField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { lugaresLibresText } from '../../lib/cupo';
import { formatDate } from '../../lib/format';
import { toId } from '../../lib/forms';
import { alumnosQueryOptions } from '../alumnos/alumnos.queries';
import { useCatalogOptions } from '../catalogs/catalogs.queries';
import { edicionesQueryOptions } from '../ediciones/ediciones.queries';
import { useCreateInscripcion } from './inscripciones.queries';

const schema = z.object({
  alumnoId: z.string().regex(/^\d+$/, 'Elegí un alumno'),
  edicionId: z.string().regex(/^\d+$/, 'Elegí una edición'),
  becaId: z.string(),
});

type Props = { alumnoId?: number; edicionId?: number };

function Body({ alumnoId, edicionId, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateInscripcion();
  const alumnos = useQuery(alumnosQueryOptions);
  const ediciones = useQuery(edicionesQueryOptions);
  const becas = useCatalogOptions('becas');

  const form = useForm({
    defaultValues: {
      alumnoId: alumnoId ? String(alumnoId) : '',
      edicionId: edicionId ? String(edicionId) : '',
      becaId: '',
    },
    validators: { onChange: schema },
    onSubmit: ({ value }) => {
      const input = schema.parse(value);
      create.mutate(
        {
          alumnoId: toId(input.alumnoId),
          edicionId: toId(input.edicionId),
          becaId: input.becaId ? toId(input.becaId) : null,
        },
        {
          onSuccess: (inscripcion) => {
            if (inscripcion.estado === 'LISTA_ESPERA') {
              notify.info(
                `No quedaban lugares: ${inscripcion.alumno} quedó en lista de espera (orden ${inscripcion.ordenEspera ?? '—'}).`,
              );
            } else {
              notify.success(`${inscripcion.alumno} quedó inscripto/a: cupo reservado y cuotas generadas.`);
            }
            onClose();
          },
        },
      );
    },
  });

  const alumnoOptions = (alumnos.data ?? []).map((alumno) => ({
    value: String(alumno.id),
    label: `${alumno.apellido}, ${alumno.nombre} · DNI ${alumno.dni}`,
  }));
  const edicionOptions = (ediciones.data ?? [])
    .filter((edicion) => edicion.estado === 'ABIERTA' || edicion.id === edicionId)
    .map((edicion) => ({
      value: String(edicion.id),
      label: `${edicion.propuesta} · ${edicion.nombre} (${lugaresLibresText(edicion.disponibles)}, ${formatDate(edicion.inscripcionHasta)} cierre)`,
    }));

  return (
    <FormModal
      open={open}
      title="Nueva inscripción"
      submitLabel="Inscribir"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={create.isPending}
      error={create.error}
    >
      <form.Field name="alumnoId">
        {(field) => (
          <FormAutocompleteField
            field={field}
            label="Alumno"
            required
            options={alumnoOptions}
            loading={alumnos.isLoading}
            disabled={alumnoId !== undefined}
            placeholder="Buscar por nombre o DNI"
          />
        )}
      </form.Field>
      <form.Field name="edicionId">
        {(field) => (
          <FormAutocompleteField
            field={field}
            label="Edición"
            required
            options={edicionOptions}
            loading={ediciones.isLoading}
            disabled={edicionId !== undefined}
            placeholder="Solo ediciones con inscripción abierta"
            noOptionsText="No hay ediciones abiertas"
          />
        )}
      </form.Field>
      <form.Field name="becaId">
        {(field) => (
          <FormSelectField
            field={field}
            label="Beca o descuento"
            options={[{ value: '', label: 'Sin beca' }, ...becas.options]}
            helperText="Si la edición no tiene lugares libres y admite lista de espera, el alumno queda en espera."
          />
        )}
      </form.Field>
    </FormModal>
  );
}

/** Alta manual de una inscripción (Administración). Puede quedar en lista de espera. */
export const NuevaInscripcionDialog = createCallable<Props, void>(({ call, alumnoId, edicionId }) => (
  <Body alumnoId={alumnoId} edicionId={edicionId} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
