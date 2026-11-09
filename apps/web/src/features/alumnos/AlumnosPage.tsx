import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageActions } from '../../components/layout/PageActions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { useMe } from '../session/session.queries';
import { AlumnoCreateDialog } from './AlumnoCreateDialog';
import { alumnosQueryOptions } from './alumnos.queries';
import { canEditAlumnos } from './alumnos.rules';
import { AlumnosTable } from './AlumnosTable';

/** Listado de alumnos: Administración gestiona; Supervisión y Contaduría consultan. */
export function AlumnosPage() {
  const { role } = useMe();
  const { data: alumnos } = useSuspenseQuery(alumnosQueryOptions);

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
      <Stack spacing={3} sx={{ flex: 1, minHeight: 0 }}>
        <AlumnosTable alumnos={alumnos} role={role} />
      </Stack>
      <AlumnoCreateDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
