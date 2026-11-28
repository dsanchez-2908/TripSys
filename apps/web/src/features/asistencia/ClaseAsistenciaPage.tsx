import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useSuspenseQuery } from '@tanstack/react-query';
import { CheckCheck } from 'lucide-react';
import { useState } from 'react';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { LinkButton } from '../../components/LinkButton';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours } from '../../lib/schedule';
import { ClaseVirtualLinks } from '../ediciones/ClaseVirtualLinks';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import {
  claseRosterQueryOptions,
  estadosAsistenciaQueryOptions,
  useSaveClaseAsistencia,
} from './asistencia.queries';
import { presenteEstado } from './asistencia.rules';

type Change = { estadoId?: number; observacion?: string };

const MAX_NOTE = 300;

/**
 * Asistencia de una clase para Administración y Supervisión: se ve el estado actual de cada alumno,
 * se corrige lo que haga falta y se envía solo lo modificado (queda en el historial como corrección).
 */
export function ClaseAsistenciaPage({ claseId }: { claseId: number }) {
  const { role } = useMe();
  const { data: roster } = useSuspenseQuery(claseRosterQueryOptions(claseId));
  const { data: catalogo } = useSuspenseQuery(estadosAsistenciaQueryOptions);
  const save = useSaveClaseAsistencia(claseId);
  const [changes, setChanges] = useState<Record<number, Change>>({});

  const estados = catalogo.filter((estado) => estado.activo).sort((a, b) => a.id - b.id);
  const { clase, alumnos } = roster;
  const presente = presenteEstado(estados);

  const effective = (inscripcionId: number, base: { estadoAsistenciaId: number | null; observacion: string | null }) => ({
    estadoId: changes[inscripcionId]?.estadoId ?? base.estadoAsistenciaId,
    observacion: changes[inscripcionId]?.observacion ?? base.observacion ?? '',
  });

  const modified = alumnos.filter((entry) => {
    const change = changes[entry.inscripcionId];
    if (!change) return false;
    const { estadoId, observacion } = effective(entry.inscripcionId, entry);
    return (
      estadoId !== null &&
      (estadoId !== entry.estadoAsistenciaId || observacion.trim() !== (entry.observacion ?? ''))
    );
  });

  const setChange = (inscripcionId: number, patch: Change) =>
    setChanges((current) => ({ ...current, [inscripcionId]: { ...current[inscripcionId], ...patch } }));

  const submit = () => {
    const registros = modified.map((entry) => {
      const { estadoId, observacion } = effective(entry.inscripcionId, entry);
      return {
        inscripcionId: entry.inscripcionId,
        estadoAsistenciaId: estadoId as number,
        observacion: observacion.trim() || null,
      };
    });
    save.mutate(registros, {
      onSuccess: () => {
        setChanges({});
        notify.success(
          roster.asistenciaCargada ? 'Corrección guardada.' : 'Asistencia guardada.',
        );
      },
    });
  };

  const registrados = alumnos.filter((entry) => entry.estadoAsistenciaId !== null).length;
  const readOnly = !roster.puedeTomarAsistencia;

  return (
    <Stack spacing={2} sx={{ maxWidth: 920, width: '100%', mx: 'auto' }}>
      <Paper sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Typography variant="h2" sx={{ fontSize: 18 }}>
              {clase.propuesta}
            </Typography>
            <StateChip
              tone={roster.asistenciaCargada ? 'success' : 'warning'}
              label={roster.asistenciaCargada ? 'Asistencia cargada' : 'Sin cargar'}
            />
          </Stack>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {clase.edicion}
            {clase.componente ? ` · ${clase.componente}` : ''}
          </Typography>
          <Typography sx={{ fontSize: 14 }}>
            Clase {clase.numero} · {formatDate(clase.fecha)} · {formatHours(clase.horaInicio, clase.horaFin)} ·
            Docente: {clase.profesor}
          </Typography>
          {clase.tema && <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{clase.tema}</Typography>}
          {clase.esVirtual && (
            <Box sx={{ pt: 1 }}>
              <ClaseVirtualLinks
                esVirtual={clase.esVirtual}
                linkProfesor={clase.linkProfesor}
                linkAlumnos={clase.linkAlumnos}
              />
            </Box>
          )}
        </Stack>
      </Paper>

      {readOnly ? (
        <Alert severity="info">
          {clase.requiereAsistencia
            ? 'Todavía no se puede cargar la asistencia de esta clase.'
            : 'Esta propuesta no requiere tomar asistencia.'}
        </Alert>
      ) : (
        <Alert severity="info" icon={false}>
          Podés corregir la asistencia en cualquier momento, y también cargarla solo para algunos
          alumnos. Cada cambio queda en el historial como corrección.
        </Alert>
      )}
      <ApiErrorAlert error={save.error} />

      <Paper sx={{ overflow: 'hidden' }}>
        <Stack
          direction="row"
          sx={{
            px: 2,
            py: 1.25,
            gap: 1,
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
            {registrados} de {alumnos.length} alumnos con asistencia registrada
          </Typography>
          {!readOnly && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<CheckCheck size={16} />}
              disabled={!presente}
              onClick={() => {
                if (!presente) return;
                setChanges((current) => ({
                  ...current,
                  ...Object.fromEntries(
                    alumnos
                      .filter((entry) => entry.estadoAsistenciaId === null)
                      .map((entry) => [entry.inscripcionId, { ...current[entry.inscripcionId], estadoId: presente.id }]),
                  ),
                }));
              }}
            >
              Marcar presentes a los que faltan
            </Button>
          )}
        </Stack>
        {alumnos.length === 0 ? (
          <Typography sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
            No hay alumnos con cursada habilitada en esta clase.
          </Typography>
        ) : (
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
            {alumnos.map((entry) => {
              const { estadoId, observacion } = effective(entry.inscripcionId, entry);
              const dirty = modified.some((item) => item.inscripcionId === entry.inscripcionId);
              return (
                <Box
                  key={entry.inscripcionId}
                  sx={{
                    px: 2,
                    py: 1.5,
                    display: 'grid',
                    gap: 1.5,
                    alignItems: 'center',
                    gridTemplateColumns: { xs: '1fr', md: 'minmax(180px, 1.2fr) 210px minmax(180px, 1.4fr)' },
                    borderLeft: 3,
                    borderColor: dirty ? 'primary.main' : 'transparent',
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontWeight: 600, fontSize: 14 }}>
                      {entry.alumno}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>DNI {entry.dni}</Typography>
                  </Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Select
                      value={estadoId ?? ''}
                      displayEmpty
                      disabled={readOnly}
                      onChange={(event) =>
                        setChange(entry.inscripcionId, { estadoId: Number(event.target.value) })
                      }
                      inputProps={{ 'aria-label': `Asistencia de ${entry.alumno}` }}
                      sx={{ flex: 1, minWidth: 0 }}
                    >
                      {entry.estadoAsistenciaId === null && (
                        <MenuItem value="" disabled>
                          Sin registrar
                        </MenuItem>
                      )}
                      {estados.map((item) => (
                        <MenuItem key={item.id} value={item.id}>
                          {item.nombre}
                        </MenuItem>
                      ))}
                    </Select>
                  </Stack>
                  <TextField
                    size="small"
                    placeholder="Observación (opcional)"
                    value={observacion}
                    disabled={readOnly}
                    onChange={(event) =>
                      setChange(entry.inscripcionId, { observacion: event.target.value.slice(0, MAX_NOTE) })
                    }
                    slotProps={{
                      htmlInput: { 'aria-label': `Observación de ${entry.alumno}`, maxLength: MAX_NOTE },
                    }}
                  />
                </Box>
              );
            })}
          </Stack>
        )}
      </Paper>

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
          to={detailTo(role, 'ediciones')}
          params={{ id: clase.edicionId }}
          color="inherit"
          sx={{ flexShrink: 0 }}
        >
          Volver a la edición
        </LinkButton>
        {!readOnly && (
          <Button
            variant="contained"
            disabled={modified.length === 0 || save.isPending}
            onClick={submit}
          >
            {modified.length > 0
              ? `Guardar ${modified.length} ${modified.length === 1 ? 'cambio' : 'cambios'}`
              : 'Guardar cambios'}
          </Button>
        )}
      </Paper>
    </Stack>
  );
}
