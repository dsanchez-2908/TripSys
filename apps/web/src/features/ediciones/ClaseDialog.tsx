import { useForm } from '@tanstack/react-form';
import { useQuery } from '@tanstack/react-query';
import { createCallable } from 'react-call';
import type { Clase, Oferta } from '../../api/ediciones';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormDateField, FormSelectField, FormSwitchField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull, toId } from '../../lib/forms';
import { profesoresQueryOptions } from '../profesores/profesores.queries';
import { useCreateClase, useUpdateClase } from './ediciones.queries';
import { claseSchema } from './ediciones.schema';

type Props = {
  edicionId: number;
  clase?: Clase;
  /** Ofertas de la edición: solo se piden si la propuesta es flexible. */
  ofertas?: Oferta[];
};

function Body({ edicionId, clase, ofertas, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const create = useCreateClase(edicionId);
  const update = useUpdateClase();
  const profesores = useQuery(profesoresQueryOptions);
  const mutation = clase ? update : create;

  const form = useForm({
    defaultValues: {
      profesorId: clase ? String(clase.profesorId) : '',
      ofertaId: clase?.ofertaId ? String(clase.ofertaId) : '',
      numero: clase ? String(clase.numero) : '',
      fecha: clase?.fecha ?? '',
      horaInicio: clase?.horaInicio.slice(0, 5) ?? '',
      horaFin: clase?.horaFin.slice(0, 5) ?? '',
      tema: clase?.tema ?? '',
      lugar: clase?.lugar ?? '',
      esVirtual: clase?.esVirtual ?? false,
      linkProfesor: clase?.linkProfesor ?? '',
      linkAlumnos: clase?.linkAlumnos ?? '',
    },
    validators: { onChange: claseSchema },
    onSubmit: ({ value }) => {
      const parsed = claseSchema.parse(value);
      const input = {
        profesorId: toId(parsed.profesorId),
        ofertaId: parsed.ofertaId ? toId(parsed.ofertaId) : null,
        ...(parsed.numero ? { numero: Number(parsed.numero) } : {}),
        fecha: parsed.fecha,
        horaInicio: parsed.horaInicio,
        horaFin: parsed.horaFin,
        tema: emptyToNull(parsed.tema),
        lugar: emptyToNull(parsed.lugar),
        esVirtual: parsed.esVirtual,
        linkProfesor: parsed.esVirtual ? emptyToNull(parsed.linkProfesor) : null,
        linkAlumnos: parsed.esVirtual ? emptyToNull(parsed.linkAlumnos) : null,
      };
      const done = {
        onSuccess: () => {
          notify.success(clase ? 'Clase actualizada.' : 'Clase agregada al cronograma.');
          onClose();
        },
      };
      if (clase) update.mutate({ id: clase.id, input }, done);
      else create.mutate(input, done);
    },
  });

  const profesorOptions = (profesores.data ?? [])
    .filter((profesor) => profesor.activo || profesor.id === clase?.profesorId)
    .map((profesor) => ({ value: String(profesor.id), label: `${profesor.apellido}, ${profesor.nombre}` }));

  return (
    <FormModal
      open={open}
      title={clase ? 'Editar clase' : 'Nueva clase'}
      submitLabel={clase ? 'Guardar' : 'Agregar clase'}
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={mutation.isPending}
      error={mutation.error}
    >
      <form.Field name="profesorId">
        {(field) => (
          <FormSelectField
            field={field}
            label="Docente de esta clase"
            required
            options={profesorOptions}
            helperText="Cada clase tiene su propio docente: una edición puede tener varios."
          />
        )}
      </form.Field>
      {ofertas && (
        <form.Field name="ofertaId">
          {(field) => (
            <FormSelectField
              field={field}
              label="Componente"
              options={[
                { value: '', label: 'Clase general de la edición' },
                ...ofertas.map((oferta) => ({ value: String(oferta.id), label: oferta.componente })),
              ]}
            />
          )}
        </form.Field>
      )}
      <FieldRow>
        <form.Field name="fecha">
          {(field) => <FormDateField field={field} label="Fecha" required />}
        </form.Field>
        <form.Field name="horaInicio">
          {(field) => <FormTextField field={field} label="Hora de inicio" type="time" required />}
        </form.Field>
        <form.Field name="horaFin">
          {(field) => <FormTextField field={field} label="Hora de fin" type="time" required />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="tema">{(field) => <FormTextField field={field} label="Tema" />}</form.Field>
        <form.Field name="lugar">{(field) => <FormTextField field={field} label="Lugar" />}</form.Field>
      </FieldRow>
      <form.Field name="esVirtual">
        {(field) => (
          <FormSwitchField
            field={field}
            label="Clase virtual"
            helperText="Se dicta por videollamada: hay que cargar los links para el profesor y para los alumnos."
          />
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.esVirtual}>
        {(esVirtual) =>
          esVirtual && (
            <FieldRow>
              <form.Field name="linkProfesor">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Link de videollamada – Profesor"
                    required
                    placeholder="https://…"
                    type="url"
                  />
                )}
              </form.Field>
              <form.Field name="linkAlumnos">
                {(field) => (
                  <FormTextField
                    field={field}
                    label="Link de videollamada – Alumnos"
                    required
                    placeholder="https://…"
                    type="url"
                  />
                )}
              </form.Field>
            </FieldRow>
          )
        }
      </form.Subscribe>
      <form.Field name="numero">
        {(field) => (
          <FormTextField
            field={field}
            label="Número de clase"
            helperText="Vacío: se asigna el siguiente número."
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          />
        )}
      </form.Field>
    </FormModal>
  );
}

/** Alta o edición de una clase del cronograma, con su docente. */
export const ClaseDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
