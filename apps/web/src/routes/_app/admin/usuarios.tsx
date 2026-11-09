import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { PageActions } from '../../../components/layout/PageActions';
import { ResetPasswordDialog } from '../../../features/users/ResetPasswordDialog';
import { UserFormDialog } from '../../../features/users/UserFormDialog';
import { usersQueryOptions } from '../../../features/users/users.queries';
import { UsersTable } from '../../../features/users/UsersTable';

export const Route = createFileRoute('/_app/admin/usuarios')({
  staticData: { breadcrumb: 'Usuarios' },
  loader: ({ context }) => context.queryClient.ensureQueryData(usersQueryOptions),
  component: UsersPage,
});

function UsersPage() {
  const { me } = Route.useRouteContext();
  const { data: users } = useSuspenseQuery(usersQueryOptions);

  return (
    <>
      <PageActions>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => UserFormDialog.call({})}>
          Nuevo usuario
        </Button>
      </PageActions>
      <Stack spacing={3} sx={{ flex: 1, minHeight: 0 }}>
        <UsersTable users={users} currentUserId={me.id} />
      </Stack>
      <UserFormDialog />
      <ResetPasswordDialog />
    </>
  );
}
