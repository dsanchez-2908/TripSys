import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Camera, Pencil } from 'lucide-react';
import { useRef, useState } from 'react';
import { type Alumno, alumnoPhotoUrl } from '../../api/alumnos';
import { notify } from '../../components/AppSnackbar';
import { FieldList } from '../../components/FieldList';
import { SectionCard } from '../../components/SectionCard';
import { formatDate, initialsOf } from '../../lib/format';
import { AlumnoEditDialog } from './AlumnoEditDialogs';
import { useUploadAlumnoFoto } from './alumnos.queries';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** Foto del alumno (o iniciales) con, si corresponde, el botón para subir una nueva. */
export function AlumnoPhoto({ alumno, canEdit }: { alumno: Alumno; canEdit: boolean }) {
  const upload = useUploadAlumnoFoto(alumno.id);
  const input = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify.error('Elegí un archivo de imagen (JPG o PNG).');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      notify.error('La foto no puede superar los 5 MB.');
      return;
    }
    upload.mutate(file, {
      onSuccess: () => {
        setVersion((current) => current + 1);
        notify.success('Foto actualizada.');
      },
      onError: (error) => notify.error(error.message),
    });
  };

  return (
    <Stack spacing={1} sx={{ alignItems: 'center' }}>
      <Avatar
        src={alumno.tieneFoto ? alumnoPhotoUrl(alumno.id, String(version)) : undefined}
        alt={`Foto de ${alumno.nombre} ${alumno.apellido}`}
        sx={{ width: 96, height: 96, fontSize: 30, fontWeight: 600, bgcolor: 'brand.tint', color: 'brand.tintText' }}
      >
        {initialsOf(alumno.nombre, alumno.apellido)}
      </Avatar>
      {canEdit && (
        <>
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<Camera size={14} />}
            disabled={upload.isPending}
            onClick={() => input.current?.click()}
          >
            {alumno.tieneFoto ? 'Cambiar foto' : 'Subir foto'}
          </Button>
        </>
      )}
    </Stack>
  );
}

export function PersonalTab({ alumno, canEdit }: { alumno: Alumno; canEdit: boolean }) {
  return (
    <SectionCard
      title="Información personal"
      actions={
        canEdit && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Pencil size={14} />}
            onClick={() => AlumnoEditDialog.call({ alumno, section: 'personal' })}
          >
            Editar
          </Button>
        )
      }
    >
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: 'auto 1fr' } }}>
        <AlumnoPhoto alumno={alumno} canEdit={canEdit} />
        <FieldList
          items={[
            { label: 'Nombre', value: alumno.nombre },
            { label: 'Apellido', value: alumno.apellido },
            { label: 'DNI', value: alumno.dni },
            { label: 'Fecha de nacimiento', value: formatDate(alumno.nacimiento) },
            { label: 'Nacionalidad', value: alumno.nacionalidad },
            { label: 'Género', value: alumno.genero },
            { label: 'Usuario', value: alumno.username },
            { label: 'Alta', value: formatDate(alumno.createdAt) },
          ]}
        />
      </Box>
      {!canEdit && !alumno.tieneFoto && (
        <Typography sx={{ mt: 2, fontSize: 12, color: 'text.secondary' }}>Sin foto cargada.</Typography>
      )}
    </SectionCard>
  );
}

export function ContactTab({ alumno, canEdit }: { alumno: Alumno; canEdit: boolean }) {
  return (
    <SectionCard
      title="Contacto"
      actions={
        canEdit && (
          <Button
            size="small"
            variant="outlined"
            startIcon={<Pencil size={14} />}
            onClick={() => AlumnoEditDialog.call({ alumno, section: 'contacto' })}
          >
            Editar
          </Button>
        )
      }
    >
      <FieldList
        items={[
          { label: 'Email', value: alumno.email },
          { label: 'Teléfono', value: alumno.telefono },
          { label: 'Domicilio', value: alumno.domicilio, wide: true },
          { label: 'Localidad', value: alumno.localidad },
          { label: 'Provincia', value: alumno.provincia },
          { label: 'País', value: alumno.pais },
        ]}
      />
    </SectionCard>
  );
}
