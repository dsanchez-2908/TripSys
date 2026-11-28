import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { UserView } from '../../api/users';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormSelectField, FormTextField, ReadOnlyField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { FieldRow, FormModal } from '../../components/FormModal';
import { ROLE_LABELS } from '../session/role-labels';
import { ProvisionalAccessNotice } from './ProvisionalAccessNotice';
import { useCreateUser, useUpdateUser } from './users.queries';
import { createUserSchema, editUserSchema, INTERNAL_ROLES } from './users.schema';

type UserFormDialogProps = { user?: UserView };

const ROLE_OPTIONS = INTERNAL_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

function CreateBody({ open, onClose }: { open: boolean; onClose: () => void }) {
  const createUser = useCreateUser();

  const form = useForm({
    defaultValues: {
      username: '',
      nombre: '',
      apellido: '',
      email: '',
      role: '' as (typeof INTERNAL_ROLES)[number] | '',
      provisionalPassword: '',
    },
    validators: { onChange: createUserSchema },
    onSubmit: ({ value }) =>
      createUser.mutate(createUserSchema.parse(value), {
        onSuccess: (created) => {
          notify.success(`Usuario ${created.username} creado.`);
          onClose();
        },
      }),
  });

  return (
    <FormModal
      open={open}
      title="Nuevo usuario interno"
      submitLabel="Crear usuario"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={createUser.isPending}
      error={createUser.error}
    >
      <form.Field name="username">
        {(field) => <FormTextField field={field} label="Usuario" required autoFocus autoComplete="off" />}
      </form.Field>
      <FieldRow>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required />}
        </form.Field>
        <form.Field name="apellido">
          {(field) => <FormTextField field={field} label="Apellido" required />}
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
      <form.Field name="role">
        {(field) => <FormSelectField field={field} label="Rol" required options={ROLE_OPTIONS} />}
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
      <ProvisionalAccessNotice />
    </FormModal>
  );
}

function EditBody({
  user,
  open,
  onClose,
}: {
  user: UserView;
  open: boolean;
  onClose: () => void;
}) {
  const updateUser = useUpdateUser();

  const form = useForm({
    defaultValues: { nombre: user.nombre, apellido: user.apellido, email: user.email ?? '' },
    validators: { onChange: editUserSchema },
    onSubmit: ({ value }) =>
      updateUser.mutate(
        { id: user.id, input: editUserSchema.parse(value) },
        {
          onSuccess: () => {
            notify.success('Usuario actualizado.');
            onClose();
          },
        },
      ),
  });

  return (
    <FormModal
      open={open}
      title="Editar usuario"
      submitLabel="Guardar"
      onClose={onClose}
      onSubmit={() => form.handleSubmit()}
      pending={updateUser.isPending}
      error={updateUser.error}
    >
      <ReadOnlyField label="Usuario" value={user.username} />
      <FieldRow>
        <form.Field name="nombre">
          {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
        </form.Field>
        <form.Field name="apellido">
          {(field) => <FormTextField field={field} label="Apellido" required />}
        </form.Field>
      </FieldRow>
      <form.Field name="email">
        {(field) => <FormTextField field={field} label="Email" type="email" required />}
      </form.Field>
    </FormModal>
  );
}

/**
 * Alta (sin `user`) o edición (con `user`) de un usuario interno.
 * Se abre con `UserFormDialog.call({ user })`; su `<UserFormDialog />` (Root) va en la página.
 */
export const UserFormDialog = createCallable<UserFormDialogProps, void>(({ call, user }) =>
  user ? (
    <EditBody user={user} open={!call.ended} onClose={() => call.end()} />
  ) : (
    <CreateBody open={!call.ended} onClose={() => call.end()} />
  ), EXIT_ANIMATION_MS);
