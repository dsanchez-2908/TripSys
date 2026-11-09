import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Camera } from 'lucide-react';
import { type FormEvent, useRef, useState } from 'react';
import { type Legajo, type MiInscripcion, type Perfil, FOTO_URL } from '../../api/portal-alumno';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { FormDateField, FormSelectField, FormTextField, ReadOnlyField } from '../../components/form/FormFields';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate, initialsOf } from '../../lib/format';
import {
  legajoQueryOptions,
  misInscripcionesQueryOptions,
  perfilQueryOptions,
  useSaveLegajo,
  useSavePerfil,
  useUploadFoto,
} from './alumno.queries';
import {
  contactoSchema,
  emptyToNull,
  GENERO_OPTIONS,
  perfilSchema,
  personalSchema,
} from './legajo.schema';
import { INSCRIPCION_BADGES } from './portal-alumno.rules';

export type LegajoTab = 'personal' | 'contacto' | 'perfil' | 'academico';

type LegajoPageProps = { tab: LegajoTab | undefined; onTabChange: (tab: LegajoTab) => void };

function SaveButton({ pending, label = 'Guardar cambios' }: { pending: boolean; label?: string }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'flex-end', pt: 1 }}>
      <Button type="submit" variant="contained" disabled={pending}>
        {label}
      </Button>
    </Stack>
  );
}

function formProps(onSubmit: () => void) {
  return {
    component: 'form' as const,
    noValidate: true,
    onSubmit: (event: FormEvent) => {
      event.preventDefault();
      event.stopPropagation();
      onSubmit();
    },
  };
}

function PhotoPicker({ legajo }: { legajo: Legajo }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUploadFoto();
  // Fuerza recargar la imagen después de subir una nueva (la URL no cambia).
  const [version, setVersion] = useState(0);

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3 }}>
      <Avatar
        src={legajo.tieneFoto ? `${FOTO_URL}?v=${version}` : undefined}
        sx={{ width: 72, height: 72, bgcolor: 'brand.tint', color: 'brand.tintText', fontWeight: 600 }}
      >
        {initialsOf(legajo.nombre, legajo.apellido)}
      </Avatar>
      <Box>
        <Button
          variant="outlined"
          startIcon={<Camera size={16} />}
          disabled={upload.isPending}
          onClick={() => input.current?.click()}
        >
          {legajo.tieneFoto ? 'Cambiar foto' : 'Subir foto'}
        </Button>
        <Typography sx={{ mt: 0.5, fontSize: 12, color: 'text.secondary' }}>
          Opcional. Imagen JPG o PNG.
        </Typography>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            upload.mutate(file, {
              onSuccess: () => {
                setVersion((current) => current + 1);
                notify.success('Foto actualizada.');
              },
              onError: (error) => notify.error(error.message),
            });
          }}
        />
      </Box>
    </Stack>
  );
}

function PersonalTab({ legajo }: { legajo: Legajo }) {
  const save = useSaveLegajo();
  const generoOptions = [...new Set([...GENERO_OPTIONS, ...(legajo.genero ? [legajo.genero] : [])])];

  const form = useForm({
    defaultValues: {
      nacimiento: legajo.nacimiento ?? '',
      nacionalidad: legajo.nacionalidad ?? '',
      genero: legajo.genero ?? '',
    },
    validators: { onChange: personalSchema },
    onSubmit: ({ value }) =>
      save.mutate(emptyToNull(personalSchema.parse(value)), {
        onSuccess: () => notify.success('Información personal guardada.'),
      }),
  });

  return (
    <Section title="Información personal" description="Tu nombre y DNI los carga la Escuela; si hay un error, avisale a Administración.">
      <PhotoPicker legajo={legajo} />
      <Stack spacing={2.5} {...formProps(() => form.handleSubmit())}>
        <ApiErrorAlert error={save.error} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <ReadOnlyField label="Nombre" value={legajo.nombre} />
          <ReadOnlyField label="Apellido" value={legajo.apellido} />
          <ReadOnlyField label="DNI" value={legajo.dni} />
        </Stack>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <form.Field name="nacimiento">
            {(field) => <FormDateField field={field} label="Fecha de nacimiento" />}
          </form.Field>
          <form.Field name="nacionalidad">
            {(field) => <FormTextField field={field} label="Nacionalidad" />}
          </form.Field>
          <form.Field name="genero">
            {(field) => (
              <FormSelectField
                field={field}
                label="Género"
                options={[
                  { value: '', label: 'Sin indicar' },
                  ...generoOptions.map((value) => ({ value, label: value })),
                ]}
              />
            )}
          </form.Field>
        </Stack>
        <SaveButton pending={save.isPending} />
      </Stack>
    </Section>
  );
}

function ContactoTab({ legajo }: { legajo: Legajo }) {
  const save = useSaveLegajo();

  const form = useForm({
    defaultValues: {
      email: legajo.email ?? '',
      telefono: legajo.telefono ?? '',
      domicilio: legajo.domicilio ?? '',
      localidad: legajo.localidad ?? '',
      provincia: legajo.provincia ?? '',
      pais: legajo.pais ?? '',
    },
    validators: { onChange: contactoSchema },
    onSubmit: ({ value }) =>
      save.mutate(emptyToNull(contactoSchema.parse(value)), {
        onSuccess: () => notify.success('Datos de contacto guardados.'),
      }),
  });

  return (
    <Section title="Contacto" description="Usamos estos datos para avisarte sobre tus cursadas y pagos.">
      <Stack spacing={2.5} {...formProps(() => form.handleSubmit())}>
        <ApiErrorAlert error={save.error} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <form.Field name="email">
            {(field) => <FormTextField field={field} label="Email" type="email" autoComplete="email" />}
          </form.Field>
          <form.Field name="telefono">
            {(field) => (
              <FormTextField field={field} label="Teléfono / WhatsApp" type="tel" autoComplete="tel" />
            )}
          </form.Field>
        </Stack>
        <form.Field name="domicilio">
          {(field) => <FormTextField field={field} label="Domicilio" autoComplete="street-address" />}
        </form.Field>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <form.Field name="localidad">
            {(field) => <FormTextField field={field} label="Localidad" />}
          </form.Field>
          <form.Field name="provincia">
            {(field) => <FormTextField field={field} label="Provincia" />}
          </form.Field>
          <form.Field name="pais">
            {(field) => <FormTextField field={field} label="País" />}
          </form.Field>
        </Stack>
        <SaveButton pending={save.isPending} />
      </Stack>
    </Section>
  );
}

function PerfilTab({ perfil, completo }: { perfil: Perfil; completo: boolean }) {
  const save = useSavePerfil();

  const form = useForm({
    defaultValues: {
      institucion: perfil.institucion ?? '',
      carrera: perfil.carrera ?? '',
      estadoAvance: perfil.estadoAvance ?? '',
      estudiosPrevios: perfil.estudiosPrevios ?? '',
      experienciaLaboral: perfil.experienciaLaboral ?? '',
      intereses: perfil.intereses ?? '',
      otrosDatos: perfil.otrosDatos ?? '',
    },
    validators: { onChange: perfilSchema },
    onSubmit: ({ value }) =>
      save.mutate(emptyToNull(perfilSchema.parse(value)), {
        onSuccess: () => notify.success('Perfil guardado. Ya podés inscribirte a las propuestas.'),
      }),
  });

  return (
    <Section
      title="Perfil académico y laboral"
      description="Se completa una sola vez y se reutiliza en todas tus inscripciones."
    >
      <Stack spacing={2.5} {...formProps(() => form.handleSubmit())}>
        <ApiErrorAlert error={save.error} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <form.Field name="institucion">
            {(field) => <FormTextField field={field} label="Institución" />}
          </form.Field>
          <form.Field name="carrera">
            {(field) => <FormTextField field={field} label="Carrera" />}
          </form.Field>
          <form.Field name="estadoAvance">
            {(field) => (
              <FormTextField field={field} label="Estado de avance" placeholder="Ej.: 2.º año, completa" />
            )}
          </form.Field>
        </Stack>
        <form.Field name="estudiosPrevios">
          {(field) => <FormTextField field={field} label="Estudios previos" multiline rows={3} />}
        </form.Field>
        <form.Field name="experienciaLaboral">
          {(field) => <FormTextField field={field} label="Experiencia laboral" multiline rows={3} />}
        </form.Field>
        <form.Field name="intereses">
          {(field) => <FormTextField field={field} label="Intereses" multiline rows={2} />}
        </form.Field>
        <form.Field name="otrosDatos">
          {(field) => <FormTextField field={field} label="Otros datos" multiline rows={2} />}
        </form.Field>
        <SaveButton pending={save.isPending} label={completo ? 'Guardar cambios' : 'Guardar perfil'} />
      </Stack>
    </Section>
  );
}

const GROUPS: { title: string; estados: MiInscripcion['estado'][] }[] = [
  { title: 'Propuestas activas', estados: ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA'] },
  { title: 'Finalizadas', estados: ['FINALIZADA'] },
  { title: 'Incompletas', estados: ['INCOMPLETA'] },
];

function AcademicTab({ inscripciones }: { inscripciones: MiInscripcion[] }) {
  return (
    <Stack spacing={2}>
      {GROUPS.map((group) => {
        const items = inscripciones.filter((item) => group.estados.includes(item.estado));
        return (
          <Section key={group.title} title={group.title} flush>
            {items.length === 0 ? (
              <EmptyState>No tenés propuestas en esta categoría.</EmptyState>
            ) : (
              <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
                {items.map((item) => (
                  <Stack
                    key={item.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    sx={{
                      px: { xs: 2, sm: 2.5 },
                      py: 1.5,
                      justifyContent: 'space-between',
                      alignItems: { sm: 'center' },
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 500 }}>{item.propuesta}</Typography>
                      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                        {item.edicion} · {formatDate(item.edicionInicio)} al {formatDate(item.edicionFin)}
                      </Typography>
                      {item.motivoCierre && (
                        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>
                          {item.motivoCierre}
                        </Typography>
                      )}
                    </Box>
                    <StateChip {...INSCRIPCION_BADGES[item.estado]} />
                  </Stack>
                ))}
              </Stack>
            )}
          </Section>
        );
      })}
    </Stack>
  );
}

/** Legajo propio en pestañas; el perfil académico y laboral se completa una vez para poder inscribirse. */
export function LegajoPage({ tab: requestedTab, onTabChange }: LegajoPageProps) {
  const { data: legajo } = useSuspenseQuery(legajoQueryOptions);
  const { data: perfil } = useSuspenseQuery(perfilQueryOptions);
  const { data: inscripciones } = useSuspenseQuery(misInscripcionesQueryOptions);
  // Sin pestaña pedida, un perfil sin completar lleva directo a su formulario (se decide una sola vez).
  const [defaultTab] = useState<LegajoTab>(() => (legajo.perfilCompleto ? 'personal' : 'perfil'));
  const tab: LegajoTab = requestedTab ?? defaultTab;

  return (
    <Stack spacing={2} sx={{ maxWidth: 960, width: '100%' }}>
      {!legajo.perfilCompleto && (
        <Alert
          severity="warning"
          action={
            tab !== 'perfil' && (
              <Button color="inherit" size="small" onClick={() => onTabChange('perfil')}>
                Completar perfil
              </Button>
            )
          }
        >
          <AlertTitle>Completá tu perfil para poder inscribirte</AlertTitle>
          Cargá tus datos académicos y laborales una sola vez: los vamos a reutilizar en cada inscripción.
        </Alert>
      )}
      <Tabs
        value={tab}
        onChange={(_event, value: LegajoTab) => onTabChange(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Secciones del legajo"
      >
        <Tab value="personal" label="Información personal" />
        <Tab value="contacto" label="Contacto" />
        <Tab value="perfil" label="Perfil académico y laboral" />
        <Tab value="academico" label="Datos académicos" />
      </Tabs>
      {tab === 'personal' && <PersonalTab legajo={legajo} />}
      {tab === 'contacto' && <ContactoTab legajo={legajo} />}
      {tab === 'perfil' && <PerfilTab perfil={perfil} completo={legajo.perfilCompleto} />}
      {tab === 'academico' && <AcademicTab inscripciones={inscripciones} />}
    </Stack>
  );
}
