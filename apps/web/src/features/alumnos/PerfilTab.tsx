import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { FieldList } from '../../components/FieldList';
import { SectionCard } from '../../components/SectionCard';
import { formatDateTime } from '../../lib/format';
import { PerfilEditDialog } from './AlumnoEditDialogs';
import { alumnoPerfilQueryOptions } from './alumnos.queries';

export function PerfilTab({ alumnoId, canEdit }: { alumnoId: number; canEdit: boolean }) {
  const { data: perfil } = useSuspenseQuery(alumnoPerfilQueryOptions(alumnoId));

  return (
    <SectionCard
      title="Perfil académico y laboral"
      actions={
        canEdit && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Pencil size={14} />}
            onClick={() => PerfilEditDialog.call({ alumnoId, perfil })}
          >
            Editar
          </Button>
        )
      }
    >
      {!perfil.completadoAt && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          El perfil todavía no fue completado.
        </Alert>
      )}
      <FieldList
        items={[
          { label: 'Institución', value: perfil.institucion },
          { label: 'Carrera', value: perfil.carrera },
          { label: 'Estado de avance', value: perfil.estadoAvance },
          { label: 'Completado', value: perfil.completadoAt ? formatDateTime(perfil.completadoAt) : null },
          { label: 'Estudios previos', value: perfil.estudiosPrevios, wide: true },
          { label: 'Experiencia laboral', value: perfil.experienciaLaboral, wide: true },
          { label: 'Intereses', value: perfil.intereses, wide: true },
          { label: 'Otros datos', value: perfil.otrosDatos, wide: true },
        ]}
      />
    </SectionCard>
  );
}
