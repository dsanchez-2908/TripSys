import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { Profesor } from '../../api/profesores';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FieldRow, FormModal } from '../../components/FormModal';
import { FormTextField, ReadOnlyField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { emptyToNull } from '../../lib/forms';
import { ProvisionalAccessNotice } from '../users/ProvisionalAccessNotice';
import { useCreateProfesor, useUpdateProfesor } from './profesores.queries';
import { createProfesorSchema, profesorLegajoSchema } from './profesores.schema';

type Props = { profesor?: Profesor };

function CreateBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateProfesor();
  const form = useForm({
    defaultValues: {
      username: '',
      provisionalPassword: '',
      nombre: '',
      apellido: '',
      dni: '',
      email: '',
      telefono: '',
      especialidad: '',
    },
    validators: { onChange: createProfesorSchema },
    onSubmit: ({ value }) => {
      const input = createProfesorSchema.parse(value);
      create.mutate(
        {
          ...input,
          dni: emptyToNull(input.dni),
          telefono: emptyToNull(input.telefono),
          especialidad: emptyToNull(input.especialidad),
        },
        {
          onSuccess: (created) => {
            notify.success(`Profesor ${created.apellido}, ${created.nombre} creado.`);
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Nuevo profesor"
      submitLabel="Crear profesor"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={create.isPending}
      error={create.error}
    >
      <FieldRow>
        <form.Field name="username">
          {(field) => <FormTextField field={field} label="Usuario" required autoFocus autoComplete="off" />}
        </form.Field>
        <form.Field name="provisionalPassword">
          {(field) => (
            <PasswordField
              field={field}
              label="Clave provisoria"
              required
              autoComplete="new-password"
              helperText="El usuario deberá cambiarla en su primer ingreso"
            />
          )}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required />}
        </form.Field>
        <form.Field name="apellido">
          {(field) => <FormTextField field={field} label="Apellido" required />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="dni">{(field) => <FormTextField field={field} label="DNI" />}</form.Field>
        <form.Field name="telefono">
          {(field) => <FormTextField field={field} label="Teléfono" />}
        </form.Field>
      </FieldRow>
      <form.Field name="email">
        {(field) => (
          <FormTextField
            field={field}
            label="Email"
            type="email"
            required
            helperText="A este email llega la clave provisoria"
          />
        )}
      </form.Field>
      <form.Field name="especialidad">
        {(field) => <FormTextField field={field} label="Especialidad" />}
      </form.Field>
      <ProvisionalAccessNotice />
    </FormModal>
  );
}

function EditBody({
  profesor,
  open,
  onClose,
}: {
  profesor: Profesor;
  open: boolean;
  onClose: () => void;
}) {
  const update = useUpdateProfesor();
  const form = useForm({
    defaultValues: {
      nombre: profesor.nombre,
      apellido: profesor.apellido,
      dni: profesor.dni ?? '',
      email: profesor.email,
      telefono: profesor.telefono ?? '',
      especialidad: profesor.especialidad ?? '',
    },
    validators: { onChange: profesorLegajoSchema },
    onSubmit: ({ value }) => {
      const input = profesorLegajoSchema.parse(value);
      update.mutate(
        {
          id: profesor.id,
          input: {
            ...input,
            dni: emptyToNull(input.dni),
            telefono: emptyToNull(input.telefono),
            especialidad: emptyToNull(input.especialidad),
          },
        },
        {
          onSuccess: () => {
            notify.success('Profesor actualizado.');
            onClose();
          },
        },
      );
    },
  });

  return (
    <FormModal
      open={open}
      title="Editar profesor"
      submitLabel="Guardar"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={update.isPending}
      error={update.error}
    >
      <ReadOnlyField label="Usuario" value={profesor.username} />
      <FieldRow>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
        </form.Field>
        <form.Field name="apellido">
          {(field) => <FormTextField field={field} label="Apellido" required />}
        </form.Field>
      </FieldRow>
      <FieldRow>
        <form.Field name="dni">{(field) => <FormTextField field={field} label="DNI" />}</form.Field>
        <form.Field name="telefono">
          {(field) => <FormTextField field={field} label="Teléfono" />}
        </form.Field>
      </FieldRow>
      <form.Field name="email">
        {(field) => <FormTextField field={field} label="Email" type="email" required />}
      </form.Field>
      <form.Field name="especialidad">
        {(field) => <FormTextField field={field} label="Especialidad" />}
      </form.Field>
    </FormModal>
  );
}

/** Alta (sin `profesor`) o edición del legajo de un profesor. */
export const ProfesorFormDialog = createCallable<Props, void>(({ call, profesor }) =>
  profesor ? (
    <EditBody profesor={profesor} open={!call.ended} onClose={() => call.end()} />
  ) : (
    <CreateBody open={!call.ended} onClose={() => call.end()} />
  ),
EXIT_ANIMATION_MS);
