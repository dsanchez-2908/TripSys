import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import { useForm } from '@tanstack/react-form';
import { createCallable } from 'react-call';
import type { UserView } from '../../api/users';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import Dialog from '../../components/Dialog';
import { FormSelectField, FormTextField, ReadOnlyField } from '../../components/form/FormFields';
import { PasswordField } from '../../components/form/PasswordField';
import { ROLE_LABELS } from '../session/role-labels';
import { useCreateUser, useUpdateUser } from './users.queries';
import {
  createUserSchema,
  editUserSchema,
  emailOrNull,
  INTERNAL_ROLES,
} from './users.schema';

type UserFormDialogProps = { user?: UserView };

const ROLE_OPTIONS = INTERNAL_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

function CreateUserForm({ onDone }: { onDone: () => void }) {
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
    onSubmit: ({ value }) => {
      const input = createUserSchema.parse(value);
      createUser.mutate(
        { ...input, email: emailOrNull(input.email) },
        {
          onSuccess: (created) => {
            notify.success(`Usuario ${created.username} creado.`);
            onDone();
          },
        },
      );
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <form.Field name="username">
            {(field) => (
              <FormTextField field={field} label="Usuario" required autoFocus autoComplete="off" />
            )}
          </form.Field>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <form.Field name="nombre">
              {(field) => <FormTextField field={field} label="Nombre" required />}
            </form.Field>
            <form.Field name="apellido">
              {(field) => <FormTextField field={field} label="Apellido" required />}
            </form.Field>
          </Stack>
          <form.Field name="email">
            {(field) => <FormTextField field={field} label="Email" type="email" />}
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
          <ApiErrorAlert error={createUser.error} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={createUser.isPending}>
          Crear usuario
        </Button>
      </DialogActions>
    </form>
  );
}

function EditUserForm({ user, onDone }: { user: UserView; onDone: () => void }) {
  const updateUser = useUpdateUser();

  const form = useForm({
    defaultValues: { nombre: user.nombre, apellido: user.apellido, email: user.email ?? '' },
    validators: { onChange: editUserSchema },
    onSubmit: ({ value }) => {
      const input = editUserSchema.parse(value);
      updateUser.mutate(
        { id: user.id, input: { ...input, email: emailOrNull(input.email) } },
        {
          onSuccess: () => {
            notify.success('Usuario actualizado.');
            onDone();
          },
        },
      );
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <ReadOnlyField label="Usuario" value={user.username} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <form.Field name="nombre">
              {(field) => <FormTextField field={field} label="Nombre" required autoFocus />}
            </form.Field>
            <form.Field name="apellido">
              {(field) => <FormTextField field={field} label="Apellido" required />}
            </form.Field>
          </Stack>
          <form.Field name="email">
            {(field) => <FormTextField field={field} label="Email" type="email" />}
          </form.Field>
          <ApiErrorAlert error={updateUser.error} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button color="inherit" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" disabled={updateUser.isPending}>
          Guardar
        </Button>
      </DialogActions>
    </form>
  );
}

/**
 * Alta (sin `user`) o edición (con `user`) de un usuario interno.
 * Se abre con `UserFormDialog.call({ user })`; su `<UserFormDialog />` (Root) va en la página.
 */
export const UserFormDialog = createCallable<UserFormDialogProps, void>(({ call, user }) => (
  <Dialog open={!call.ended} onClose={() => call.end()} fullWidth maxWidth="sm">
    <DialogTitle>{user ? 'Editar usuario' : 'Nuevo usuario'}</DialogTitle>
    {user ? (
      <EditUserForm user={user} onDone={() => call.end()} />
    ) : (
      <CreateUserForm onDone={() => call.end()} />
    )}
  </Dialog>
), EXIT_ANIMATION_MS);
