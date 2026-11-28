import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import type { GridColDef } from '@mui/x-data-grid';
import { useQuery } from '@tanstack/react-query';
import { Copy, Mail } from 'lucide-react';
import { createCallable } from 'react-call';
import type { ListaEsperaContacto, ListaEsperaContactosFilter } from '../../api/lista-espera';
import { ApiErrorAlert } from '../../components/ApiErrorAlert';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/data-table/DataTable';
import Dialog from '../../components/Dialog';
import { listaEsperaContactosQueryOptions } from './lista-espera.queries';

type Props = ListaEsperaContactosFilter & { titulo: string };

const uniqueEmails = (contactos: ListaEsperaContacto[]): string[] => [
  ...new Set(
    contactos.flatMap((contacto) => (contacto.email?.trim() ? [contacto.email.trim().toLowerCase()] : [])),
  ),
];

const columns: GridColDef<ListaEsperaContacto & { id: string }>[] = [
  { field: 'orden', headerName: 'Orden', width: 80, align: 'right', headerAlign: 'right' },
  { field: 'alumno', headerName: 'Alumno', flex: 1, minWidth: 170 },
  { field: 'email', headerName: 'Email', flex: 1.2, minWidth: 200, valueGetter: (value: string | null) => value ?? '—' },
  {
    field: 'telefono',
    headerName: 'Teléfono',
    width: 140,
    valueGetter: (value: string | null) => value ?? '—',
  },
  { field: 'edicion', headerName: 'Edición', flex: 1, minWidth: 160 },
];

function Body({ titulo, propuestaId, edicionId, open, onClose }: Props & { open: boolean; onClose: () => void }) {
  const { data, isLoading, error } = useQuery(listaEsperaContactosQueryOptions({ propuestaId, edicionId }));
  const contactos = data ?? [];
  const emails = uniqueEmails(contactos);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      notify.success(`Se copiaron ${emails.length} ${emails.length === 1 ? 'email' : 'emails'}.`);
    } catch {
      notify.error('No se pudo copiar al portapapeles: copiá los emails a mano desde la tabla.');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Contactos en lista de espera</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Alert severity="info" icon={false} sx={{ fontSize: 13 }}>
            {titulo}. Usalos para avisar a los alumnos cuando se crea una nueva edición. Copiá los emails
            o abrí un mail con todos en copia oculta (CCO).
          </Alert>
          <ApiErrorAlert error={error} />
          <DataTable
            density="standard"
            rowHeight={44}
            rows={contactos.map((contacto) => ({ ...contacto, id: `${contacto.edicionId}-${contacto.alumnoId}` }))}
            columns={columns}
            loading={isLoading}
            fit="content"
            hideFooter={contactos.length <= 25}
            searchPlaceholder="Buscar alumno o email…"
            emptyMessage="No hay alumnos en lista de espera."
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', rowGap: 1 }}>
        <Button color="inherit" onClick={onClose}>
          Cerrar
        </Button>
        <Button
          variant="outlined"
          startIcon={<Copy size={16} />}
          disabled={emails.length === 0}
          onClick={() => void copy()}
        >
          Copiar emails
        </Button>
        <Button
          variant="contained"
          startIcon={<Mail size={16} />}
          disabled={emails.length === 0}
          component="a"
          href={`mailto:?bcc=${encodeURIComponent(emails.join(','))}`}
        >
          Escribirles un mail
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Contactos de la lista de espera de una propuesta o edición: `ContactosListaEsperaDialog.call({ titulo, edicionId })`. */
export const ContactosListaEsperaDialog = createCallable<Props, void>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={() => call.end()} />
), EXIT_ANIMATION_MS);
