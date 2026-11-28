import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useNavigate } from '@tanstack/react-router';
import { ExternalLink, KeyRound, Pencil, UserCheck, UserX } from 'lucide-react';
import type { ReactNode } from 'react';
import type { UserView } from '../../api/users';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { StateChip } from '../../components/StateChip';
import { UserAvatar } from '../../components/UserAvatar';
import { formatDateTime } from '../../lib/format';
import { detailTo } from '../session/backoffice';
import { ROLE_LABELS } from '../session/role-labels';
import { UserFormDialog } from './UserFormDialog';
import { useResetUserPassword, useUpdateUser } from './users.queries';
import { canToggleActive, isInternalRole } from './users.rules';

const fullName = (user: UserView) => `${user.nombre} ${user.apellido}`;

const BLOCKED_LABEL = 'Bloqueado: no cambió la clave a tiempo';

/** Texto de la columna «Clave provisoria»: bloqueo por plazo o vencimiento de la clave provisoria. */
function provisionalLabel(user: UserView): string {
  if (user.blockReason === 'PLAZO_CLAVE_VENCIDO') return BLOCKED_LABEL;
  if (user.mustChangePassword) {
    return user.provisionalExpiresAt
      ? `Clave provisoria vence ${formatDateTime(user.provisionalExpiresAt)}`
      : 'Debe cambiar la clave';
  }
  return '';
}

type UsersTableProps = {
  users: UserView[];
  currentUserId: number;
  loading?: boolean;
  toolbarExtra?: ReactNode;
};

export function UsersTable({ users, currentUserId, loading, toolbarExtra }: UsersTableProps) {
  const navigate = useNavigate();
  const updateUser = useUpdateUser();
  const resetPassword = useResetUserPassword();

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
      minWidth: 210,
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
    { field: 'username', headerName: 'Usuario', flex: 1, minWidth: 130 },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.3,
      minWidth: 190,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'role',
      headerName: 'Rol',
      width: 130,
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
      width: 110,
      valueGetter: (_value, row) => (row.active ? 'Activo' : 'Inactivo'),
      renderCell: ({ row }) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
          <StateChip tone={row.active ? 'success' : 'neutral'} label={row.active ? 'Activo' : 'Inactivo'} />
        </Box>
      ),
    },
    {
      field: 'mustChangePassword',
      headerName: 'Clave provisoria',
      width: 330,
      sortable: false,
      valueGetter: (_value, row) => provisionalLabel(row),
      renderCell: ({ row }) => {
        const label = provisionalLabel(row);
        if (!label) return null;
        return (
          <Box sx={{ display: 'flex', alignItems: 'center', height: '100%' }}>
            <StateChip tone={row.blockReason ? 'error' : 'warning'} label={label} />
          </Box>
        );
      },
    },
    {
      field: 'lastLoginAt',
      headerName: 'Último ingreso',
      width: 150,
      valueGetter: (_value, row) => (row.lastLoginAt ? formatDateTime(row.lastLoginAt) : 'Nunca'),
    },
  ];

  const editAction = (user: UserView): RowAction => {
    if (isInternalRole(user.role)) {
      return { label: 'Editar', icon: Pencil, onSelect: () => UserFormDialog.call({ user }) };
    }
    // Alumnos y profesores se editan en su legajo / listado: acá solo se activan y se restablece la clave.
    return user.alumnoId !== null
      ? {
          label: 'Editar en su legajo',
          icon: ExternalLink,
          onSelect: () =>
            void navigate({ to: detailTo('ADMINISTRADOR', 'alumnos'), params: { id: user.alumnoId ?? 0 } }),
        }
      : {
          label: 'Editar en Profesores',
          icon: ExternalLink,
          onSelect: () => void navigate({ to: '/admin/profesores' }),
        };
  };

  const rowActions = (user: UserView): RowAction[] => [
    editAction(user),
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
      onSelect: () =>
        void ProvisionalPasswordDialog.call({
          subject: fullName(user),
          reset: (provisionalPassword) => resetPassword.mutateAsync({ id: user.id, provisionalPassword }),
        }),
    },
  ];

  return (
    <DataTable
      rows={users}
      columns={columns}
      rowActions={rowActions}
      loading={loading}
      pinActions
      toolbarExtra={toolbarExtra}
      emptyMessage="No hay usuarios para mostrar."
    />
  );
}
