import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageActions } from '../../components/layout/PageActions';
import { useMe } from '../session/session.queries';
import { PropuestaFormDialog } from './PropuestaFormDialog';
import { propuestasQueryOptions } from './propuestas.queries';
import { canManagePropuestas } from './propuestas.rules';
import { PropuestasTable } from './PropuestasTable';

/** Catálogo de propuestas: Administración gestiona; Supervisión consulta. */
export function PropuestasPage() {
  const { role } = useMe();
  const { data: propuestas } = useSuspenseQuery(propuestasQueryOptions);

  return (
    <>
      {canManagePropuestas(role) && (
        <PageActions>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => PropuestaFormDialog.call({})}>
            Nueva propuesta
          </Button>
        </PageActions>
      )}
      <Stack spacing={3} sx={{ flex: 1, minHeight: 0 }}>
        <PropuestasTable propuestas={propuestas} role={role} />
      </Stack>
      <PropuestaFormDialog />
    </>
  );
}
