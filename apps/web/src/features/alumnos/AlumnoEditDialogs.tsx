import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { Alumno, AlumnoPerfil } from '../../api/alumnos';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormDateField, FormSelectField, FormTextField } from '../../components/form/FormFields';
import { FieldRow, FormModal } from '../../components/FormModal';
import { emptyToNull } from '../../lib/forms';
import { useSaveAlumnoPerfil, useUpdateAlumno } from './alumnos.queries';
import { contactSchema, GENERO_OPTIONS, perfilSchema, personalSchema } from './alumnos.schema';

type Section = 'personal' | 'contacto';

function PersonalBody({ alumno, open, onClose }: { alumno: Alumno; open: boolean; onClose: () => void }) {
  const update = useUpdateAlumno(alumno.id);
  const generoOptions = [
    { value: '', label: 'Sin dato' },
    ...(alumno.genero && !GENERO_OPTIONS.includes(alumno.genero) ? [alumno.genero] : []).map((g) => ({
      value: g,
      label: g,
    })),
    ...GENERO_OPTIONS.map((g) => ({ value: g, label: g })),
  ];
  const form = useForm({
    defaultValues: {
      nombre: alumno.nombre,
      apellido: alumno.apellido,
      dni: alumno.dni,
      nacimiento: alumno.nacimiento ?? '',
      nacionalidad: alumno.nacionalidad ?? '',
      genero: alumno.genero ?? '',
    },
    validators: { onChange: personalSchema },
    onSubmit: ({ value }) => {
      const input = personalSchema.parse(value);
      update.mutate(
        {
          ...input,
          nacimiento: emptyToNull(input.nacimiento),
          nacionalidad: emptyToNull(input.nacionalidad),
          genero: emptyToNull(input.genero),
        },
        {
          onSuccess: () => {
            notify.success('Información personal actualizada.');
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Editar información personal"
      submitLabel="Guardar"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={update.isPending}
      error={update.error}
    >
      <FieldRow>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
        </form.Field>
        <form.Field name="apellido">
          {(field) => <FormTextField field={field} label="Apellido" required />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="dni">
          {(field) => <FormTextField field={field} label="DNI" required />}
        </form.Field>
        <form.Field name="nacimiento">
          {(field) => <FormDateField field={field} label="Fecha de nacimiento" />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="nacionalidad">
          {(field) => <FormTextField field={field} label="Nacionalidad" />}
        </form.Field>
        <form.Field name="genero">
          {(field) => <FormSelectField field={field} label="Género" options={generoOptions} />}
        </form.Field>
      </FieldRow>
    </FormModal>
  );
}

function ContactBody({ alumno, open, onClose }: { alumno: Alumno; open: boolean; onClose: () => void }) {
  const update = useUpdateAlumno(alumno.id);
  const form = useForm({
    defaultValues: {
      email: alumno.email ?? '',
      telefono: alumno.telefono ?? '',
      domicilio: alumno.domicilio ?? '',
      localidad: alumno.localidad ?? '',
      provincia: alumno.provincia ?? '',
      pais: alumno.pais ?? '',
    },
    validators: { onChange: contactSchema },
    onSubmit: ({ value }) => {
      const input = contactSchema.parse(value);
      update.mutate(
        {
          email: emptyToNull(input.email),
          telefono: emptyToNull(input.telefono),
          domicilio: emptyToNull(input.domicilio),
          localidad: emptyToNull(input.localidad),
          provincia: emptyToNull(input.provincia),
          pais: emptyToNull(input.pais),
        },
        {
          onSuccess: () => {
            notify.success('Datos de contacto actualizados.');
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Editar contacto"
      submitLabel="Guardar"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={update.isPending}
      error={update.error}
    >
      <FieldRow>
        <form.Field name="email">
          {(field) => <FormTextField field={field} label="Email" type="email" autoFocus />}
        </form.Field>
        <form.Field name="telefono">
          {(field) => <FormTextField field={field} label="Teléfono" />}
        </form.Field>
      </FieldRow>
      <form.Field name="domicilio">
        {(field) => <FormTextField field={field} label="Domicilio" />}
      </form.Field>
      <FieldRow>
        <form.Field name="localidad">
          {(field) => <FormTextField field={field} label="Localidad" />}
        </form.Field>
        <form.Field name="provincia">
          {(field) => <FormTextField field={field} label="Provincia" />}
        </form.Field>
      </FieldRow>
      <form.Field name="pais">{(field) => <FormTextField field={field} label="País" />}</form.Field>
    </FormModal>
  );
}

/** Edita una sección del legajo (información personal o contacto): solo Administración. */
export const AlumnoEditDialog = createCallable<{ alumno: Alumno; section: Section }, void>(
  ({ call, alumno, section }) =>
    section === 'personal' ? (
      <PersonalBody alumno={alumno} open={!call.ended} onClose={() => call.end()} />
    ) : (
      <ContactBody alumno={alumno} open={!call.ended} onClose={() => call.end()} />
    ),
  EXIT_ANIMATION_MS,
);

function PerfilBody({
  alumnoId,
  perfil,
  open,
  onClose,
}: {
  alumnoId: number;
  perfil: AlumnoPerfil;
  open: boolean;
  onClose: () => void;
}) {
  const save = useSaveAlumnoPerfil(alumnoId);
  const form = useForm({
    defaultValues: {
      institucion: perfil.institucion ?? '',
      carrera: perfil.carrera ?? '',
      estadoAvance: perfil.estadoAvance ?? '',
      estudiosPrevios: perfil.estudiosPrevios ?? '',
      experienciaLaboral: perfil.experienciaLaboral ?? '',
      intereses: perfil.intereses ?? '',
      otrosDatos: perfil.otrosDatos ?? '',
    },
    validators: { onChange: perfilSchema },
    onSubmit: ({ value }) => {
      const input = perfilSchema.parse(value);
      save.mutate(
        {
          institucion: emptyToNull(input.institucion),
          carrera: emptyToNull(input.carrera),
          estadoAvance: emptyToNull(input.estadoAvance),
          estudiosPrevios: emptyToNull(input.estudiosPrevios),
          experienciaLaboral: emptyToNull(input.experienciaLaboral),
          intereses: emptyToNull(input.intereses),
          otrosDatos: emptyToNull(input.otrosDatos),
        },
        {
          onSuccess: () => {
            notify.success('Perfil académico y laboral guardado.');
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Editar perfil académico y laboral"
      submitLabel="Guardar"
      maxWidth="md"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={save.isPending}
      error={save.error}
    >
      <FieldRow>
        <form.Field name="institucion">
          {(field) => <FormTextField field={field} label="Institución" autoFocus />}
        </form.Field>
        <form.Field name="carrera">
          {(field) => <FormTextField field={field} label="Carrera" />}
        </form.Field>
        <form.Field name="estadoAvance">
          {(field) => <FormTextField field={field} label="Estado de avance" />}
        </form.Field>
      </FieldRow>
      <form.Field name="estudiosPrevios">
        {(field) => <FormTextField field={field} label="Estudios previos" multiline rows={3} />}
      </form.Field>
      <form.Field name="experienciaLaboral">
        {(field) => <FormTextField field={field} label="Experiencia laboral" multiline rows={3} />}
      </form.Field>
      <form.Field name="intereses">
        {(field) => <FormTextField field={field} label="Intereses" multiline rows={2} />}
      </form.Field>
      <form.Field name="otrosDatos">
        {(field) => <FormTextField field={field} label="Otros datos" multiline rows={2} />}
      </form.Field>
    </FormModal>
  );
}

export const PerfilEditDialog = createCallable<{ alumnoId: number; perfil: AlumnoPerfil }, void>(
  ({ call, alumnoId, perfil }) => (
    <PerfilBody alumnoId={alumnoId} perfil={perfil} open={!call.ended} onClose={() => call.end()} />
  ),
  EXIT_ANIMATION_MS,
);
