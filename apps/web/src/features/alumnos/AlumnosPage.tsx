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
import { AlumnoCreateDialog } from './AlumnoCreateDialog';
import { alumnosSearchQueryOptions } from './alumnos.queries';
import { canEditAlumnos } from './alumnos.rules';
import { alumnoSearchFields, toAlumnoFilter } from './alumnos.search';
import { AlumnosTable } from './AlumnosTable';

/** Listado de alumnos: Administración gestiona; Supervisión y Contaduría consultan. */
export function AlumnosPage() {
  const { role } = useMe();
  const [values, setValues] = useState<SearchValues>({});
  const filter = useMemo(() => toAlumnoFilter(values), [values]);
  const { data, isFetching, error } = useQuery(alumnosSearchQueryOptions(filter));
  const options = useEdicionPropuestaOptions();
  const fields = useMemo(() => alumnoSearchFields(options), [options]);

  if (error) throw error;

  return (
    <>
      {canEditAlumnos(role) && (
        <PageActions>
          <Button
            variant="contained"
            startIcon={<Plus size={16} />}
            onClick={() => AlumnoCreateDialog.call()}
          >
            Nuevo alumno
          </Button>
        </PageActions>
      )}
      <Stack spacing={2} sx={{ flex: 1, minHeight: 0 }}>
        <AdvancedSearchPanel fields={fields} value={values} onApply={setValues} />
        <AlumnosTable alumnos={data ?? []} role={role} loading={isFetching} />
      </Stack>
      <AlumnoCreateDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
