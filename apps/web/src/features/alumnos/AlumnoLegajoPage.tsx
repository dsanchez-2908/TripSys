import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { alumnoPhotoUrl } from '../../api/alumnos';
import { PageActions } from '../../components/layout/PageActions';
import { ProvisionalPasswordDialog } from '../../components/ProvisionalPasswordDialog';
import { StateChip } from '../../components/StateChip';
import { TabsView } from '../../components/TabsView';
import { initialsOf } from '../../lib/format';
import { AlumnoEditDialog, PerfilEditDialog } from './AlumnoEditDialogs';
import { AlumnoEstadoChip } from '../status/StatusChips';
import { AlumnoPagosTab } from '../pagos/AlumnoPagosTab';
import { useMe } from '../session/session.queries';
import { AcademicTab } from './AcademicTab';
import { alumnoQueryOptions, resetAlumnoPasswordFn } from './alumnos.queries';
import { canEditAlumnos, visibleLegajoTabs } from './alumnos.rules';
import { AsistenciasTab } from './AsistenciasTab';
import { ContactTab, PersonalTab } from './AlumnoInfoTabs';
import { NovedadesTab } from './NovedadesTab';
import { PerfilTab } from './PerfilTab';

/** Legajo digital del alumno. Las pestañas visibles y las acciones de edición dependen del rol. */
export function AlumnoLegajoPage({ id }: { id: number }) {
  const { role } = useMe();
  const { data: alumno } = useSuspenseQuery(alumnoQueryOptions(id));
  const canEdit = canEditAlumnos(role);
  const visible = new Set(visibleLegajoTabs(role));

  return (
    <>
      {canEdit && (
        <PageActions>
          <Button
            variant="outlined"
            startIcon={<KeyRound size={16} />}
            onClick={() =>
              ProvisionalPasswordDialog.call({
                subject: `${alumno.apellido}, ${alumno.nombre}`,
                reset: resetAlumnoPasswordFn(alumno.id),
              })
            }
          >
            Restablecer clave
          </Button>
        </PageActions>
      )}
      <Stack spacing={3}>
        <Paper sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction="row" spacing={2.5} sx={{ alignItems: 'center' }}>
            <Avatar
              src={alumno.tieneFoto ? alumnoPhotoUrl(alumno.id) : undefined}
              sx={{ width: 64, height: 64, fontSize: 22, fontWeight: 600, bgcolor: 'brand.tint', color: 'brand.tintText' }}
            >
              {initialsOf(alumno.nombre, alumno.apellido)}
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="h2" noWrap sx={{ fontSize: 20 }}>
                {alumno.apellido}, {alumno.nombre}
              </Typography>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                DNI {alumno.dni} · Usuario {alumno.username}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <AlumnoEstadoChip estado={alumno.estado} />
              <StateChip
                tone={alumno.perfilCompleto ? 'success' : 'warning'}
                label={alumno.perfilCompleto ? 'Legajo completo' : 'Legajo incompleto'}
              />
            </Stack>
          </Stack>
        </Paper>
        <TabsView
          label="Legajo digital"
          tabs={[
            {
              value: 'personal',
              label: 'Información personal',
              render: () => <PersonalTab alumno={alumno} canEdit={canEdit} />,
            },
            {
              value: 'contacto',
              label: 'Contacto',
              render: () => <ContactTab alumno={alumno} canEdit={canEdit} />,
            },
            {
              value: 'perfil',
              label: 'Perfil académico y laboral',
              hidden: !visible.has('perfil'),
              render: () => <PerfilTab alumnoId={id} canEdit={canEdit} />,
            },
            {
              value: 'academico',
              label: 'Datos académicos',
              hidden: !visible.has('academico'),
              render: () => <AcademicTab alumnoId={id} />,
            },
            {
              value: 'pagos',
              label: 'Pagos',
              render: () => <AlumnoPagosTab alumnoId={id} />,
            },
            {
              value: 'asistencias',
              label: 'Asistencias',
              hidden: !visible.has('asistencias'),
              render: () => <AsistenciasTab alumnoId={id} />,
            },
            {
              value: 'novedades',
              label: 'Novedades',
              hidden: !visible.has('novedades'),
              render: () => <NovedadesTab alumnoId={id} canEdit={canEdit} />,
            },
          ]}
        />
      </Stack>
      <AlumnoEditDialog />
      <PerfilEditDialog />
      <ProvisionalPasswordDialog />
    </>
  );
}
