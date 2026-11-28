import { createFileRoute } from '@tanstack/react-router';
import { usersQueryOptions } from '../../../features/users/users.queries';
import { UsersPage } from '../../../features/users/UsersPage';

export const Route = createFileRoute('/_app/admin/usuarios')({
  staticData: { breadcrumb: 'Usuarios' },
  loader: ({ context }) => context.queryClient.ensureQueryData(usersQueryOptions()),
  component: UsersPage,
});
