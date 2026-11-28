import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useNavigate } from '@tanstack/react-router';
import { Eye, KeyRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Alumno } from '../../api/alumnos';
import type { Role } from '../../api/me';
import { DataTable } from '../../components/data-table/DataTable';
import type { RowAction } from '../../components/data-table/row-actions';
import { FilterSelect } from '../../components/FilterSelect';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { StateChip } from '../../components/StateChip';
import { UserAvatar } from '../../components/UserAvatar';
import { detailTo } from '../session/backoffice';
import { AlumnoEstadoChip } from '../status/StatusChips';
import { resetAlumnoPasswordFn } from './alumnos.queries';
import { canEditAlumnos } from './alumnos.rules';

export const alumnoFullName = (alumno: Pick<Alumno, 'nombre' | 'apellido'>) =>
  `${alumno.apellido}, ${alumno.nombre}`;

export function AlumnosTable({
  alumnos,
  role,
  loading,
}: {
  alumnos: Alumno[];
  role: Role;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  const [estado, setEstado] = useState('');
  const rows = useMemo(
    () => alumnos.filter((alumno) => estado === '' || alumno.estado === estado),
    [alumnos, estado],
  );

  const open = (id: number) => void navigate({ to: detailTo(role, 'alumnos'), params: { id } });

  const columns: GridColDef<Alumno>[] = [
    {
      field: 'apellido',
      headerName: 'Alumno',
      flex: 1.4,
      minWidth: 230,
      valueGetter: (_value, row) => alumnoFullName(row),
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', height: '100%' }}>
          <UserAvatar nombre={row.nombre} apellido={row.apellido} size={26} />
          <Typography noWrap sx={{ fontSize: 14, fontWeight: 500 }}>
            {alumnoFullName(row)}
          </Typography>
        </Stack>
      ),
    },
    { field: 'dni', headerName: 'DNI', width: 110 },
    { field: 'username', headerName: 'Usuario', flex: 1, minWidth: 130 },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1.2,
      minWidth: 190,
      valueGetter: (value: string | null) => value ?? '—',
    },
    {
      field: 'perfilCompleto',
      headerName: 'Legajo',
      width: 130,
      valueGetter: (_value, row) => (row.perfilCompleto ? 'Completo' : 'Incompleto'),
      renderCell: ({ row }) => (
        <StateChip
          tone={row.perfilCompleto ? 'success' : 'warning'}
          label={row.perfilCompleto ? 'Completo' : 'Incompleto'}
        />
      ),
    },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 110,
      valueGetter: (_value, row) => (row.estado === 'ACTIVO' ? 'Activo' : 'Inactivo'),
      renderCell: ({ row }) => <AlumnoEstadoChip estado={row.estado} />,
    },
  ];

  const rowActions = (alumno: Alumno): RowAction[] => [
    { label: 'Ver legajo', icon: Eye, onSelect: () => open(alumno.id) },
    ...(canEditAlumnos(role)
      ? [
          {
            label: 'Restablecer clave',
            icon: KeyRound,
            onSelect: () =>
              void ProvisionalPasswordDialog.call({
                subject: alumnoFullName(alumno),
                reset: resetAlumnoPasswordFn(alumno.id),
              }),
          },
        ]
      : []),
  ];

  return (
    <DataTable
      rows={rows}
      columns={columns}
      rowActions={rowActions}
      loading={loading}
      onRowClick={({ row }) => open(row.id)}
      sx={{ '& .MuiDataGrid-row': { cursor: 'pointer' } }}
      searchPlaceholder="Buscar por nombre, DNI o usuario…"
      emptyMessage="No hay alumnos para mostrar."
      toolbarExtra={
        <FilterSelect
          label="Estado"
          value={estado}
          onChange={setEstado}
          options={[
            { value: 'ACTIVO', label: 'Activos' },
            { value: 'INACTIVO', label: 'Inactivos' },
          ]}
        />
      }
    />
  );
}
