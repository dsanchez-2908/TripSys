import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { KeyRound, Pencil, UserCheck, UserX } from 'lucide-react';
import type { UserView } from '../../api/users';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { StateChip } from '../../components/StateChip';
import { UserAvatar } from '../../components/UserAvatar';
import { formatDateTime } from '../../lib/format';
import { ROLE_LABELS } from '../session/role-labels';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { UserFormDialog } from './UserFormDialog';
import { useUpdateUser } from './users.queries';
import { canToggleActive } from './users.rules';

const fullName = (user: UserView) => `${user.nombre} ${user.apellido}`;

export function UsersTable({ users, currentUserId }: { users: UserView[]; currentUserId: number }) {
  const updateUser = useUpdateUser();

  const toggleActive = async (user: UserView) => {
    const activating = !user.active;
    const confirmed = await ConfirmDialog.call({
      title: activating ? 'Activar usuario' : 'Desactivar usuario',
      message: activating
        ? `${fullName(user)} va a poder ingresar de nuevo al sistema.`
        : `${fullName(user)} ya no va a poder ingresar al sistema.`,
      confirmLabel: activating ? 'Activar' : 'Desactivar',
      destructive: !activating,
    });
    if (!confirmed) return;

    updateUser.mutate(
      { id: user.id, input: { active: activating } },
      {
        onSuccess: () => notify.success(activating ? 'Usuario activado.' : 'Usuario desactivado.'),
        onError: (error) => notify.error(error.message),
      },
    );
  };

  const columns: GridColDef<UserView>[] = [
    {
      field: 'nombre',
      headerName: 'Nombre',
      flex: 1.4,
      minWidth: 220,
      valueGetter: (_value, row) => fullName(row),
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', height: '100%' }}>
          <UserAvatar nombre={row.nombre} apellido={row.apellido} size={26} />
          <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
            {fullName(row)}
          </Typography>
        </Stack>
      ),
    },
    { field: 'username', headerName: 'Usuario', flex: 1, minWidth: 140 },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.3,
      minWidth: 200,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'role',
      headerName: 'Rol',
      width: 140,
      valueGetter: (_value, row) => ROLE_LABELS[row.role],
      renderCell: ({ value }) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <Chip size="small" variant="outlined" label={value} />
        </Box>
      ),
    },
    {
      field: 'active',
      headerName: 'Estado',
      width: 120,
      valueGetter: (_value, row) => (row.active ? 'Activo' : 'Inactivo'),
      renderCell: ({ row }) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <StateChip tone={row.active ? 'success' : 'neutral'} label={row.active ? 'Activo' : 'Inactivo'} />
        </Box>
      ),
    },
    {
      field: 'lastLoginAt',
      headerName: 'Último ingreso',
      width: 160,
      valueGetter: (_value, row) => (row.lastLoginAt ? formatDateTime(row.lastLoginAt) : 'Nunca'),
    },
    {
      field: 'mustChangePassword',
      headerName: 'Clave',
      width: 170,
      sortable: false,
      valueGetter: (_value, row) => (row.mustChangePassword ? 'Debe cambiar clave' : ''),
      renderCell: ({ row }) =>
        row.mustChangePassword ? (
          <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <StateChip tone="warning" label="Debe cambiar clave" />
          </Box>
        ) : null,
    },
  ];

  const rowActions = (user: UserView): RowAction[] => [
    { label: 'Editar', icon: Pencil, onSelect: () => UserFormDialog.call({ user }) },
    {
      label: user.active ? 'Desactivar' : 'Activar',
      icon: user.active ? UserX : UserCheck,
      tone: user.active ? 'destructive' : 'default',
      disabled: !canToggleActive(user, currentUserId),
      onSelect: () => toggleActive(user),
    },
    {
      label: 'Restablecer clave',
      icon: KeyRound,
      onSelect: () => ResetPasswordDialog.call({ user }),
    },
  ];

  return (
    <DataTable
      rows={users}
      columns={columns}
      rowActions={rowActions}
      searchPlaceholder="Buscar usuarios…"
      emptyMessage="No hay usuarios para mostrar."
    />
  );
}
