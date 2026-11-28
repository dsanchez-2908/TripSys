import { useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { createCallable } from 'react-call';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FieldRow, FormModal } from '../../components/FormModal';
import { FormTextField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { ProvisionalAccessNotice } from '../users/ProvisionalAccessNotice';
import { useCreateAlumno } from './alumnos.queries';
import { createAlumnoSchema } from './alumnos.schema';

function Body({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const create = useCreateAlumno();
  const form = useForm({
    defaultValues: {
      username: '',
      provisionalPassword: '',
      nombre: '',
      apellido: '',
      dni: '',
      email: '',
    },
    validators: { onChange: createAlumnoSchema },
    onSubmit: ({ value }) => {
      const input = createAlumnoSchema.parse(value);
      create.mutate(input, {
        onSuccess: (alumno) => {
          notify.success(`Alumno ${alumno.apellido}, ${alumno.nombre} creado. Completá su legajo.`);
          onClose();
          void navigate({ to: '/admin/alumnos/$id', params: { id: alumno.id } });
        },
      });
    },
  });

  return (
    <FormModal
      open={open}
      title="Nuevo alumno"
      submitLabel="Crear alumno"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={create.isPending}
      error={create.error}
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
      </FieldRow>
      <FieldRow>
        <form.Field name="username">
          {(field) => <FormTextField field={field} label="Usuario" required autoComplete="off" />}
        </form.Field>
        <form.Field name="provisionalPassword">
          {(field) => (
            <PasswordField
              field={field}
              label="Clave provisoria"
              required
              autoComplete="new-password"
              helperText="El alumno deberá cambiarla en su primer ingreso"
            />
          )}
        </form.Field>
      </FieldRow>
      <ProvisionalAccessNotice />
    </FormModal>
  );
}

/** Alta parcial del alumno (nombre, documento y usuario); el resto lo completa en su legajo. */
export const AlumnoCreateDialog = createCallable<void, void>(({ call }) => (
  <Body open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
