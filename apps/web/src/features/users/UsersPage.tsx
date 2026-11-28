import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useQuery } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Role } from '../../api/me';
import { FilterSelect } from '../../components/FilterSelect';
import { PageActions } from '../../components/layout/PageActions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { useDebounced } from '../../lib/useDebounced';
import { textOrUndefined, withoutEmpty } from '../../lib/search-filters';
import { ROLE_LABELS } from '../session/role-labels';
import { useMe } from '../session/session.queries';
import { UserFormDialog } from './UserFormDialog';
import { usersQueryOptions } from './users.queries';
import { UsersTable } from './UsersTable';

const ROLE_OPTIONS = (Object.keys(ROLE_LABELS) as Role[]).map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));

/** Usuarios de todos los roles: el filtro por rol y la búsqueda los resuelve el servidor. */
export function UsersPage() {
  const me = useMe();
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);

  const filter = useMemo(
    () =>
      withoutEmpty({
        role: (role || undefined) as Role | undefined,
        search: textOrUndefined(debouncedSearch),
      }),
    [role, debouncedSearch],
  );
  const { data, isFetching, error } = useQuery(usersQueryOptions(filter));

  if (error) throw error;

  return (
    <>
      <PageActions>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => UserFormDialog.call({})}>
          Nuevo usuario interno
        </Button>
      </PageActions>
      <Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <Alert severity="info">
          Acá figuran todos los usuarios. Los alumnos y profesores se dan de alta y se editan desde su
          propio legajo; desde esta pantalla podés activarlos, desactivarlos o restablecer su clave.
        </Alert>
        <UsersTable
          users={data ?? []}
          currentUserId={me.id}
          loading={isFetching}
          toolbarExtra={
            <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flex: 1 }}>
              <TextField
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por nombre, usuario o email…"
                slotProps={{
                  htmlInput: { 'aria-label': 'Buscar usuarios' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start" sx={{ ml: 1, mr: 0 }}>
                        <Search size={16} />
                      </InputAdornment>
                    ),
                  },
                }}
                sx={{ width: { xs: '100%', sm: 340 } }}
              />
              <FilterSelect label="Rol" value={role} onChange={setRole} options={ROLE_OPTIONS} allLabel="Todos" />
            </Stack>
          }
        />
      </Stack>
      <UserFormDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
