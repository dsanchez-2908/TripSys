import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { KeyRound, Pencil, UserCheck, UserX } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Role } from '../../api/me';
import type { Profesor } from '../../api/profesores';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { FilterSelect } from '../../components/FilterSelect';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { UserAvatar } from '../../components/UserAvatar';
import { ActivoChip } from '../status/StatusChips';
import { ProfesorFormDialog } from './ProfesorFormDialog';
import { resetProfesorPasswordFn, useUpdateProfesor } from './profesores.queries';
import { canManageProfesores } from './profesores.rules';

const fullName = (profesor: Profesor) => `${profesor.apellido}, ${profesor.nombre}`;

export function ProfesoresTable({
  profesores,
  role,
  loading,
}: {
  profesores: Profesor[];
  role: Role;
  loading?: boolean;
}) {
  const update = useUpdateProfesor();
  const [activeFilter, setActiveFilter] = useState('');
  const canManage = canManageProfesores(role);

  const rows = useMemo(
    () =>
      profesores.filter((profesor) =>
        activeFilter === '' ? true : profesor.activo === (activeFilter === 'true'),
      ),
    [profesores, activeFilter],
  );

  const toggleActive = async (profesor: Profesor) => {
    const activating = !profesor.activo;
    const confirmed = await ConfirmDialog.call({
      title: activating ? 'Activar profesor' : 'Desactivar profesor',
      message: activating
        ? `${fullName(profesor)} va a poder ingresar de nuevo al sistema.`
        : `${fullName(profesor)} ya no va a poder ingresar ni dictar clases nuevas.`,
      confirmLabel: activating ? 'Activar' : 'Desactivar',
      destructive: !activating,
    });
    if (!confirmed) return;
    update.mutate(
      { id: profesor.id, input: { activo: activating } },
      {
        onSuccess: () => notify.success(activating ? 'Profesor activado.' : 'Profesor desactivado.'),
        onError: (error) => notify.error(error.message),
      },
    );
  };

  const columns: GridColDef<Profesor>[] = [
    {
      field: 'apellido',
      headerName: 'Profesor',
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
    { field: 'username', headerName: 'Usuario', flex: 1, minWidth: 130 },
    { field: 'dni', headerName: 'DNI', width: 110, valueGetter: (value: string | null) => value ?? '—' },
    { field: 'email', headerName: 'Email', flex: 1.3, minWidth: 200 },
    {
      field: 'telefono',
      headerName: 'Teléfono',
      width: 140,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'especialidad',
      headerName: 'Especialidad',
      flex: 1,
      minWidth: 150,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'activo',
      headerName: 'Estado',
      width: 110,
      valueGetter: (_value, row) => (row.activo ? 'Activo' : 'Inactivo'),
      renderCell: ({ row }) => <ActivoChip activo={row.activo} />,
    },
  ];

  const rowActions = canManage
    ? (profesor: Profesor): RowAction[] => [
        { label: 'Editar', icon: Pencil, onSelect: () => ProfesorFormDialog.call({ profesor }) },
        {
          label: profesor.activo ? 'Desactivar' : 'Activar',
          icon: profesor.activo ? UserX : UserCheck,
          tone: profesor.activo ? 'destructive' : 'default',
          onSelect: () => toggleActive(profesor),
        },
        {
          label: 'Restablecer clave',
          icon: KeyRound,
          onSelect: () =>
            ProvisionalPasswordDialog.call({
              subject: fullName(profesor),
              reset: resetProfesorPasswordFn(profesor.id),
            }),
        },
      ]
    : undefined;

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowActions={rowActions}
      loading={loading}
      searchPlaceholder="Buscar profesores…"
      emptyMessage="No hay profesores para mostrar."
      toolbarExtra={
        <FilterSelect
          label="Estado"
          value={activeFilter}
          onChange={setActiveFilter}
          options={[
            { value: 'true', label: 'Activos' },
            { value: 'false', label: 'Inactivos' },
          ]}
        />
      }
    />
  );
}
