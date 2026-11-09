import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageActions } from '../../components/layout/PageActions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { useMe } from '../session/session.queries';
import { ProfesorFormDialog } from './ProfesorFormDialog';
import { profesoresQueryOptions } from './profesores.queries';
import { canManageProfesores } from './profesores.rules';
import { ProfesoresTable } from './ProfesoresTable';

/** Pantalla de profesores, compartida por Administración (gestiona) y Supervisión (consulta). */
export function ProfesoresPage() {
  const { role } = useMe();
  const { data: profesores } = useSuspenseQuery(profesoresQueryOptions);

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
      <Stack spacing={3} sx={{ flex: 1, minHeight: 0 }}>
        <ProfesoresTable profesores={profesores} role={role} />
      </Stack>
      <ProfesorFormDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
