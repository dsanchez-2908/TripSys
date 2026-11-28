import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Video } from 'lucide-react';
import type { ClaseContext } from '../../api/portal-profesor';
import { CopyValueButton } from '../../components/CopyValueButton';

/** Acceso del profesor a una clase virtual: entrar con su link y copiar el link de los alumnos. */
export function ClaseVirtualAcciones({
  clase,
}: {
  clase: Pick<ClaseContext, 'esVirtual' | 'linkProfesor' | 'linkAlumnos'>;
}) {
  if (!clase.esVirtual) return null;
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
      {clase.linkProfesor && (
        <Button
          component="a"
          href={clase.linkProfesor}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<Video size={16} />}
        >
          Entrar a la clase
        </Button>
      )}
      {clase.linkAlumnos && (
        <CopyValueButton value={clase.linkAlumnos} label="Link para alumnos" text="Copiar link para alumnos" />
      )}
    </Stack>
  );
}
