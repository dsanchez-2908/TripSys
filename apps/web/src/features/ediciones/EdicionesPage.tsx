import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { PageActions } from '../../components/layout/PageActions';
import { useMe } from '../session/session.queries';
import { EdicionFormDialog } from './EdicionFormDialog';
import { edicionesQueryOptions } from './ediciones.queries';
import { canManageEdiciones } from './ediciones.rules';
import { EdicionesTable } from './EdicionesTable';

/** Ediciones de todas las propuestas: Administración gestiona; Supervisión y Contaduría consultan. */
export function EdicionesPage() {
  const { role } = useMe();
  const { data: ediciones } = useSuspenseQuery(edicionesQueryOptions);

  return (
    <>
      {canManageEdiciones(role) && (
        <PageActions>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => EdicionFormDialog.call({})}>
            Nueva edición
          </Button>
        </PageActions>
      )}
      <Stack spacing={3} sx={{ flex: 1, minHeight: 0 }}>
        <EdicionesTable ediciones={ediciones} role={role} />
      </Stack>
      <EdicionFormDialog />
    </>
  );
}
