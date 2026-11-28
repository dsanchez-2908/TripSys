import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import type { Theme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { CheckCheck, MessageSquarePlus, MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import type { EstadoAsistencia, RosterEntry } from '../../api/portal-profesor';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LinkButton } from '../../components/LinkButton';
import { StateChip, type Tone } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours } from '../../lib/schedule';
import {
  bloqueoAsistencia,
  estadoTone,
  isAusente,
  presenteEstado,
} from './asistencia.rules';
import { ClaseVirtualAcciones } from './ClaseVirtualAcciones';
import {
  estadosAsistenciaQueryOptions,
  rosterQueryOptions,
  useSaveAsistencia,
} from './profesor.queries';

type Marks = Record<number, number | null>;
type Notes = Record<number, string>;

const MAX_NOTE = 300;

/** Botón segmentado de un estado: seleccionado se tiñe con el tono del estado (claro y oscuro). */
const segmentSx = (tone: Tone) => (theme: Theme) => {
  const colors = (theme.vars ?? theme).palette.tones[tone];
  return {
    minHeight: 44,
    px: 1.5,
    flex: '1 1 0',
    textTransform: 'none',
    fontSize: 13,
    lineHeight: 1.2,
    '&.Mui-selected, &.Mui-selected:hover': {
      bgcolor: colors.bg,
      color: colors.fg,
      borderColor: colors.dot,
      fontWeight: 600,
    },
  };
};

type StudentRowProps = {
  entry: RosterEntry;
  estados: EstadoAsistencia[];
  value: number | null;
  note: string;
  disabled: boolean;
  /** Resalta al alumno sin estado cuando se intentó guardar. */
  missing: boolean;
  onChange: (estadoId: number | null) => void;
  onNote: (note: string) => void;
};

function StudentRow({ entry, estados, value, note, disabled, missing, onChange, onNote }: StudentRowProps) {
  const [open, setOpen] = useState(note !== '');

  return (
    <Box
      sx={{
        px: { xs: 1.5, sm: 2.5 },
        py: 1.5,
        borderLeft: 3,
        borderColor: missing ? 'error.main' : 'transparent',
      }}
    >
      <Stack spacing={1.25}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 600, fontSize: 15 }}>{entry.alumno}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>DNI {entry.dni}</Typography>
          </Box>
          <IconButton
            size="small"
            disabled={disabled}
            aria-label={open ? 'Ocultar observación' : 'Agregar observación'}
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
            color={note ? 'primary' : 'default'}
          >
            {note ? <MessageSquareText size={18} /> : <MessageSquarePlus size={18} />}
          </IconButton>
        </Stack>
        <ToggleButtonGroup
          exclusive
          fullWidth
          size="small"
          disabled={disabled}
          value={value}
          onChange={(_event, next: number | null) => onChange(next)}
          aria-label={`Asistencia de ${entry.alumno}`}
          sx={{ flexWrap: { xs: 'wrap', sm: 'nowrap' }, gap: { xs: 0.5, sm: 0 } }}
        >
          {estados.map((estado) => (
            <ToggleButton
              key={estado.id}
              value={estado.id}
              sx={[
                segmentSx(estadoTone(estado)),
                { flexBasis: { xs: 'calc(50% - 2px)', sm: 0 }, borderRadius: { xs: '10px !important', sm: undefined } },
              ]}
            >
              {estado.nombre}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        {missing && (
          <Typography role="alert" sx={{ fontSize: 12, color: 'error.main' }}>
            Marcá el estado de {entry.alumno}.
          </Typography>
        )}
        <Collapse in={open} unmountOnExit>
          <TextField
            fullWidth
            size="small"
            disabled={disabled}
            placeholder="Observación (opcional)"
            value={note}
            onChange={(event) => onNote(event.target.value.slice(0, MAX_NOTE))}
            slotProps={{ htmlInput: { 'aria-label': `Observación de ${entry.alumno}`, maxLength: MAX_NOTE } }}
          />
        </Collapse>
      </Stack>
    </Box>
  );
}

/** Carga rápida de asistencia (pensada para el celular): un toque por alumno y un solo guardado. */
export function TomarAsistenciaPage({ claseId }: { claseId: number }) {
  const { data: roster } = useSuspenseQuery(rosterQueryOptions(claseId));
  const { data: catalogo } = useSuspenseQuery(estadosAsistenciaQueryOptions);
  const save = useSaveAsistencia(claseId);
  const navigate = useNavigate();
  const [triedToSave, setTriedToSave] = useState(false);

  // Orden del catálogo por id: Presente, Ausente, Ausente con justificación, Tarde.
  const estados = catalogo.filter((estado) => estado.activo).sort((a, b) => a.id - b.id);
  const { clase, alumnos } = roster;
  const blocked = bloqueoAsistencia(clase, roster.puedeTomarAsistencia, roster.asistenciaCargada);
  // Ya cargada y sin permiso para corregir: se consulta, no se edita.
  const soloLectura = roster.asistenciaCargada && !roster.puedeTomarAsistencia;
  // La primera carga es definitiva y el API exige a todos los alumnos de la clase.
  const primeraCarga = !roster.asistenciaCargada;

  const [marks, setMarks] = useState<Marks>(() =>
    Object.fromEntries(alumnos.map((entry) => [entry.inscripcionId, entry.estadoAsistenciaId])),
  );
  const [notes, setNotes] = useState<Notes>(() =>
    Object.fromEntries(alumnos.map((entry) => [entry.inscripcionId, entry.observacion ?? ''])),
  );

  const estadoById = new Map(estados.map((estado) => [estado.id, estado]));
  const marked = alumnos.filter((entry) => marks[entry.inscripcionId] != null);
  const ausentes = marked.filter((entry) => {
    const estado = estadoById.get(marks[entry.inscripcionId]!);
    return estado ? isAusente(estado) : false;
  }).length;
  const presentes = marked.length - ausentes;
  const sinMarcar = alumnos.length - marked.length;
  const presente = presenteEstado(estados);

  function setMark(entry: RosterEntry, next: number | null) {
    // Lo ya guardado se corrige, no se borra (el API no quita registros).
    if (next === null && entry.estadoAsistenciaId !== null) return;
    setMarks((current) => ({ ...current, [entry.inscripcionId]: next }));
  }

  async function guardar() {
    if (primeraCarga && sinMarcar > 0) {
      setTriedToSave(true);
      notify.error(
        `Marcá el estado de todos los alumnos antes de guardar (${sinMarcar} sin marcar).`,
      );
      return;
    }
    if (primeraCarga) {
      const ok = await ConfirmDialog.call({
        title: 'Guardar asistencia',
        message: 'Una vez guardada la asistencia no podrás modificarla. ¿Querés guardarla?',
        confirmLabel: 'Guardar',
      });
      if (!ok) return;
    }
    const registros = marked.map((entry) => ({
      inscripcionId: entry.inscripcionId,
      estadoAsistenciaId: marks[entry.inscripcionId]!,
      observacion: notes[entry.inscripcionId]?.trim() || null,
    }));
    save.mutate(registros, {
      onSuccess: () => {
        notify.success('Asistencia guardada.');
        // La clase ya no figura entre las pendientes: se vuelve a la lista.
        void navigate({ to: '/profesor/clases' });
      },
      onError: (error) => notify.error(error.message),
    });
  }

  return (
    <Stack spacing={2} sx={{ maxWidth: 760, width: '100%', mx: 'auto', pb: 1 }}>
      <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={0.5}>
          <Typography variant="h2" sx={{ fontSize: 18 }}>
            {clase.propuesta}
          </Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {clase.edicion}
            {clase.componente ? ` · ${clase.componente}` : ''}
          </Typography>
          <Typography sx={{ fontSize: 14 }}>
            Clase {clase.numero} · {formatDate(clase.fecha)} · {formatHours(clase.horaInicio, clase.horaFin)}
          </Typography>
          {clase.tema && <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{clase.tema}</Typography>}
          {clase.esVirtual && (
            <Stack direction="row" spacing={1} sx={{ pt: 1, alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
              <StateChip tone="info" label="Virtual" />
              {!roster.asistenciaCargada && <ClaseVirtualAcciones clase={clase} />}
            </Stack>
          )}
        </Stack>
      </Paper>

      {blocked && <Alert severity="info">{blocked}</Alert>}
      {!blocked && primeraCarga && alumnos.length > 0 && (
        <Alert severity="info" icon={false}>
          Marcá el estado de todos los alumnos. Una vez guardada la asistencia no podrás modificarla.
        </Alert>
      )}
      <ApiErrorAlert error={save.error} />

      {alumnos.length === 0 ? (
        <Paper>
          <Typography sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
            No hay alumnos con cursada habilitada en esta clase.
          </Typography>
        </Paper>
      ) : (
        <Paper sx={{ overflow: 'hidden' }}>
          <Stack
            direction="row"
            sx={{
              px: { xs: 1.5, sm: 2.5 },
              py: 1.25,
              gap: 1,
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
              <StateChip tone="success" label={`${presentes} presentes`} />
              <StateChip tone="error" label={`${ausentes} ausentes`} />
              {sinMarcar > 0 && <StateChip tone="neutral" label={`${sinMarcar} sin marcar`} />}
            </Stack>
            {!soloLectura && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<CheckCheck size={16} />}
                disabled={!!blocked || !presente}
                onClick={() => {
                  if (!presente) return;
                  setMarks(Object.fromEntries(alumnos.map((entry) => [entry.inscripcionId, presente.id])));
                }}
              >
                Marcar todos presentes
              </Button>
            )}
          </Stack>
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
            {alumnos.map((entry) => (
              <StudentRow
                key={entry.inscripcionId}
                entry={entry}
                estados={estados}
                value={marks[entry.inscripcionId] ?? null}
                note={notes[entry.inscripcionId] ?? ''}
                disabled={!!blocked}
                missing={triedToSave && primeraCarga && marks[entry.inscripcionId] == null}
                onChange={(next) => setMark(entry, next)}
                onNote={(note) => setNotes((current) => ({ ...current, [entry.inscripcionId]: note }))}
              />
            ))}
          </Stack>
        </Paper>
      )}

      <Paper
        sx={{
          position: 'sticky',
          bottom: { xs: 8, sm: 0 },
          zIndex: 2,
          p: 1.5,
          display: 'flex',
          gap: 1.5,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <LinkButton
          to="/profesor/ediciones/$id"
          params={{ id: clase.edicionId }}
          color="inherit"
          sx={{ flexShrink: 0 }}
        >
          Volver
        </LinkButton>
        {!soloLectura && (
          <Button
            variant="contained"
            size="large"
            sx={{ flex: 1, maxWidth: 320 }}
            disabled={!!blocked || (!primeraCarga && marked.length === 0) || save.isPending}
            onClick={() => void guardar()}
          >
            Guardar asistencia
          </Button>
        )}
      </Paper>
    </Stack>
  );
}
