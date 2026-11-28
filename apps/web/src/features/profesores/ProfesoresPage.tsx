import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdvancedSearchPanel, type SearchValues } from '../../components/AdvancedSearchPanel';
import { PageActions } from '../../components/layout/PageActions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { useEdicionPropuestaOptions } from '../ediciones/useEdicionPropuestaOptions';
import { useMe } from '../session/session.queries';
import { ProfesorFormDialog } from './ProfesorFormDialog';
import { profesoresSearchQueryOptions } from './profesores.queries';
import { canManageProfesores } from './profesores.rules';
import { profesorSearchFields, toProfesorFilter } from './profesores.search';
import { ProfesoresTable } from './ProfesoresTable';

/** Pantalla de profesores, compartida por Administración (gestiona) y Supervisión (consulta). */
export function ProfesoresPage() {
  const { role } = useMe();
  const [values, setValues] = useState<SearchValues>({});
  const filter = useMemo(() => toProfesorFilter(values), [values]);
  const { data, isFetching, error } = useQuery(profesoresSearchQueryOptions(filter));
  const options = useEdicionPropuestaOptions();
  const fields = useMemo(() => profesorSearchFields(options), [options]);

  if (error) throw error;

  return (
    <>
      {canManageProfesores(role) && (
        <PageActions>
          <Button
            variant="contained"
            startIcon={<Plus size={16} />}
            onClick={() => ProfesorFormDialog.call({})}
          >
            Nuevo profesor
          </Button>
        </PageActions>
      )}
      <Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <AdvancedSearchPanel fields={fields} value={values} onApply={setValues} />
        <ProfesoresTable profesores={data ?? []} role={role} loading={isFetching} />
      </Stack>
      <ProfesorFormDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
