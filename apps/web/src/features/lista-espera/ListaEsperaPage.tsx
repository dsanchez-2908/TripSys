import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { ChevronDown, Eye, Mail } from 'lucide-react';
import { useId, useState } from 'react';
import type { EdicionEstado } from '../../api/ediciones';
import type { ListaEsperaEdicion, ListaEsperaPropuesta } from '../../api/lista-espera';
import { DataTable } from '../../components/data-table/DataTable';
import { EmptyState } from '../../components/Section';
import { StateChip } from '../../components/StateChip';
import { cupoText } from '../../lib/cupo';
import { formatDate } from '../../lib/format';
import { detailTo } from '../session/backoffice';
import { useMe } from '../session/session.queries';
import { EdicionEstadoChip } from '../status/StatusChips';
import { ContactosListaEsperaDialog } from './ContactosListaEsperaDialog';
import { listaEsperaResumenQueryOptions } from './lista-espera.queries';

type Row = ListaEsperaEdicion & { id: number };

function EdicionesTable({ propuesta }: { propuesta: ListaEsperaPropuesta }) {
  const { role } = useMe();
  const navigate = useNavigate();
  const open = (edicionId: number) =>
    void navigate({ to: detailTo(role, 'ediciones'), params: { id: edicionId } });

  const columns: GridColDef<Row>[] = [
    { field: 'edicion', headerName: 'Edición', flex: 1, minWidth: 180 },
    {
      field: 'estado',
      headerName: 'Estado',
      width: 130,
      renderCell: ({ row }) => <EdicionEstadoChip estado={row.estado as EdicionEstado} />,
    },
    { field: 'inicio', headerName: 'Inicio', width: 110, valueGetter: (value: string) => formatDate(value) },
    {
      field: 'cupoMaximo',
      headerName: 'Cupo',
      width: 110,
      align: 'right',
      headerAlign: 'right',
      valueGetter: (_value, row) => cupoText(row.cupoMaximo),
    },
    { field: 'ocupados', headerName: 'Ocupados', width: 100, align: 'right', headerAlign: 'right' },
    {
      field: 'enEspera',
      headerName: 'En espera',
      width: 110,
      align: 'right',
      headerAlign: 'right',
      renderCell: ({ row }) => <StateChip tone={row.enEspera > 0 ? 'info' : 'neutral'} label={String(row.enEspera)} />,
    },
    {
      field: '__acciones',
      headerName: '',
      width: 290,
      sortable: false,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', height: '100%' }}>
          <Button size="small" variant="outlined" startIcon={<Eye size={14} />} onClick={() => open(row.edicionId)}>
            Ir a la edición
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<Mail size={14} />}
            disabled={row.enEspera === 0}
            onClick={() =>
              void ContactosListaEsperaDialog.call({
                edicionId: row.edicionId,
                titulo: `${propuesta.propuesta} · ${row.edicion}`,
              })
            }
          >
            Ver contactos
          </Button>
        </Stack>
      ),
    },
  ];

  return (
    <DataTable
      density="standard"
      rowHeight={48}
      rows={propuesta.ediciones.map((edicion) => ({ ...edicion, id: edicion.edicionId }))}
      columns={columns}
      fit="content"
      hideFooter
      emptyMessage="Sin ediciones con alumnos en espera."
    />
  );
}

/** Propuesta con espera: cabecera con total y contactos, y la tabla de ediciones desplegable. */
function PropuestaCard({ propuesta, defaultOpen }: { propuesta: ListaEsperaPropuesta; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Stack
        direction="row"
        spacing={1.5}
        sx={{ alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 1 }}
      >
        <Button
          color="inherit"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={contentId}
          startIcon={
            <ChevronDown
              size={18}
              style={{ transform: open ? 'rotate(180deg)' : undefined, transition: 'transform 150ms' }}
            />
          }
          sx={{ minWidth: 0, justifyContent: 'flex-start', gap: 0.5 }}
        >
          <Typography noWrap sx={{ fontWeight: 600 }}>
            {propuesta.propuesta}
          </Typography>
        </Button>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
          <StateChip
            tone="info"
            label={`${propuesta.totalEnEspera} ${propuesta.totalEnEspera === 1 ? 'alumno en espera' : 'alumnos en espera'}`}
          />
          <Button
            size="small"
            variant="outlined"
            startIcon={<Mail size={14} />}
            onClick={() =>
              void ContactosListaEsperaDialog.call({
                propuestaId: propuesta.propuestaId,
                titulo: `Toda la lista de espera de ${propuesta.propuesta}`,
              })
            }
          >
            Ver contactos
          </Button>
        </Stack>
      </Stack>
      <Collapse in={open} unmountOnExit>
        <Box id={contentId} sx={{ px: 1.5, pb: 1.5 }}>
          <EdicionesTable propuesta={propuesta} />
        </Box>
      </Collapse>
    </Paper>
  );
}

/** Ediciones con alumnos en espera, agrupadas por propuesta: sirve para decidir abrir una nueva edición. */
export function ListaEsperaPage() {
  const { data, error } = useQuery(listaEsperaResumenQueryOptions);

  if (error) throw error;

  const propuestas = data ?? [];

  return (
    <Stack spacing={2} sx={{ maxWidth: 1180 }}>
      <Alert severity="info">
        Cuando se libera un lugar, el primero de la lista recibe un mail para informar el pago. Si hay
        mucha espera en una propuesta, conviene abrir una nueva edición y avisar a los alumnos desde
        «Ver contactos».
      </Alert>
      {propuestas.length === 0 ? (
        <EmptyState>No hay alumnos en lista de espera.</EmptyState>
      ) : (
        propuestas.map((propuesta, index) => (
          <PropuestaCard key={propuesta.propuestaId} propuesta={propuesta} defaultOpen={index === 0} />
        ))
      )}
      <ContactosListaEsperaDialog />
    </Stack>
  );
}
