import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { FormTextField } from '../../components/form/FormFields';
import { SectionCard } from '../../components/SectionCard';
import { formatDateTime } from '../../lib/format';
import { novedadesQueryOptions, useAddNovedad } from './alumnos.queries';
import { novedadSchema } from './alumnos.schema';

function NovedadForm({ alumnoId }: { alumnoId: number }) {
  const add = useAddNovedad(alumnoId);
  const form = useForm({
    defaultValues: { texto: '' },
    validators: { onChange: novedadSchema },
    onSubmit: ({ value, formApi }) =>
      add.mutate(novedadSchema.parse(value).texto, {
        onSuccess: () => {
          notify.success('Novedad agregada.');
          formApi.reset();
        },
      }),
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        form.handleSubmit();
      }}
    >
      <Stack spacing={1.5}>
        <form.Field name="texto">
          {(field) => (
            <FormTextField field={field} label="Nuevo comentario" multiline rows={3} placeholder="Escribí una novedad del alumno…" />
          )}
        </form.Field>
        <ApiErrorAlert error={add.error} />
        <Box>
          <Button type="submit" variant="contained" disabled={add.isPending}>
            Agregar comentario
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}

/** Historial de novedades del alumno (más recientes primero); solo Administración agrega. */
export function NovedadesTab({ alumnoId, canEdit }: { alumnoId: number; canEdit: boolean }) {
  const { data: novedades } = useSuspenseQuery(novedadesQueryOptions(alumnoId));
  const ordered = [...novedades].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Stack spacing={3}>
      {canEdit && (
        <SectionCard title="Agregar novedad">
          <NovedadForm alumnoId={alumnoId} />
        </SectionCard>
      )}
      <SectionCard title={`Novedades (${ordered.length})`}>
        {ordered.length === 0 ? (
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
            El alumno no tiene novedades registradas.
          </Typography>
        ) : (
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />} spacing={2}>
            {ordered.map((novedad) => (
              <Box key={novedad.id}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{novedad.autor}</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                    {formatDateTime(novedad.createdAt)}
                  </Typography>
                </Stack>
                <Typography sx={{ mt: 0.5, fontSize: 14, whiteSpace: 'pre-line' }}>
                  {novedad.texto}
                </Typography>
              </Box>
            ))}
          </Stack>
        )}
      </SectionCard>
    </Stack>
  );
}
