import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { ResumenAlumno } from '../../api/portal-profesor';
import { DataTable } from '../../components/data-table/DataTable';
import { EmptyState, Section } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { asistenciaCargada } from './asistencia.rules';
import { ClaseItem, ClaseList } from './ClaseItem';
import { edicionBadge } from './edicion-estado';
import {
  misClasesQueryOptions,
  misEdicionesQueryOptions,
  resumenAsistenciaQueryOptions,
} from './profesor.queries';

const COLUMNS: GridColDef<ResumenAlumno>[] = [
  { field: 'alumno', headerName: 'Alumno', flex: 1.5, minWidth: 200 },
  { field: 'dni', headerName: 'DNI', width: 120 },
  { field: 'registradas', headerName: 'Registradas', width: 120, type: 'number' },
  { field: 'faltas', headerName: 'Faltas', width: 90, type: 'number' },
  {
    field: 'porcentajeAsistencia',
    headerName: 'Asistencia',
    width: 120,
    type: 'number',
    valueFormatter: (value: number | null) =>
      value === null ? '—' : `${value.toLocaleString('es-AR')} %`,
  },
];

/** Detalle de una edición del profesor: sus clases (con asistencia) y el resumen por alumno. */
export function EdicionDetallePage({ edicionId }: { edicionId: number }) {
  const { data: ediciones } = useSuspenseQuery(misEdicionesQueryOptions);
  const { data: clases } = useSuspenseQuery(misClasesQueryOptions(edicionId));
  const { data: resumen } = useSuspenseQuery(resumenAsistenciaQueryOptions(edicionId));
  const [verCargadas, setVerCargadas] = useState(false);
  const edicion = ediciones.find((item) => item.edicionId === edicionId);
  const cargadas = clases.filter(asistenciaCargada).length;
  // Por defecto solo las clases pendientes de tomar asistencia: las cargadas son de solo lectura.
  const visibles = verCargadas ? clases : clases.filter((clase) => !asistenciaCargada(clase));

  return (
    <Stack spacing={2} sx={{ maxWidth: 1000, width: '100%' }}>
      <Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
          <Typography variant="h2" sx={{ fontSize: 20 }}>
            {edicion?.propuesta ?? resumen.edicion}
          </Typography>
          {edicion && <StateChip {...edicionBadge(edicion.estado)} />}
        </Stack>
        <Typography sx={{ color: 'text.secondary' }}>
          {resumen.edicion}
          {edicion && ` · ${formatDate(edicion.inicio)} al ${formatDate(edicion.fin)} · ${edicion.modalidad}`}
        </Typography>
      </Box>

      <Section
        title="Mis clases"
        description="Solo las clases que dictás en esta edición."
        action={
          cargadas > 0 && (
            <FormControlLabel
              label="Ver clases con asistencia cargada"
              sx={{ '& .MuiFormControlLabel-label': { fontSize: 13 } }}
              control={
                <Switch
                  size="small"
                  checked={verCargadas}
                  onChange={(event) => setVerCargadas(event.target.checked)}
                />
              }
            />
          )
        }
        flush
      >
        {clases.length === 0 ? (
          <EmptyState>No tenés clases en esta edición.</EmptyState>
        ) : visibles.length === 0 ? (
          <EmptyState>No tenés clases pendientes de tomar asistencia.</EmptyState>
        ) : (
          <ClaseList>
            {visibles.map((clase) => (
              <ClaseItem key={clase.claseId} clase={clase} showEdicion={false} />
            ))}
          </ClaseList>
        )}
      </Section>

      <Section
        title="Asistencia por alumno"
        description={`${resumen.clasesDictadas} ${resumen.clasesDictadas === 1 ? 'clase dictada' : 'clases dictadas'} en la edición.`}
        flush
      >
        <DataTable
          rows={resumen.alumnos}
          columns={COLUMNS}
          getRowId={(row) => row.inscripcionId}
          fit="content"
          emptyMessage="Todavía no hay alumnos con cursada habilitada."
          searchPlaceholder="Buscar alumno"
        />
      </Section>
    </Stack>
  );
}
