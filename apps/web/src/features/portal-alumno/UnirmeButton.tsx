import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Video } from 'lucide-react';
import type { ClaseAlumno } from '../../api/portal-alumno';
import { CopyValueButton } from '../../components/CopyValueButton';

type UnirmeProps = {
  clase: Pick<ClaseAlumno, 'esVirtual' | 'linkAlumnos'>;
  /** Con `copy` suma el botón para copiar el link. */
  copy?: boolean;
  size?: 'small' | 'medium';
};

/** «Unirme a la clase» (link de la clase virtual en pestaña nueva) y, opcional, copiar el link. */
export function UnirmeButton({ clase, copy = false, size = 'small' }: UnirmeProps) {
  if (!clase.esVirtual || !clase.linkAlumnos) return null;
  return (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
      <Button
        component="a"
        href={clase.linkAlumnos}
        target="_blank"
        rel="noopener noreferrer"
        variant="contained"
        size={size}
        startIcon={<Video size={16} />}
      >
        Unirme a la clase
      </Button>
      {copy && <CopyValueButton value={clase.linkAlumnos} label="Link" size={size} />}
    </Stack>
  );
}
