import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import DialogContentText from '@mui/material/DialogContentText';
import Typography from '@mui/material/Typography';
import { useForm } from '@tanstack/react-form';
import { useRef, useState } from 'react';
import { createCallable } from 'react-call';
import { z } from 'zod';
import type { SolicitudFactura } from '../../api/pagos';
import { notify } from '../../components/AppSnackbar';
import { EXIT_ANIMATION_MS } from '../../components/ConfirmDialog';
import { FormTextField } from '../../components/form/FormFields';
import { FormModal } from '../../components/FormModal';
import { useUploadFactura } from '../pagos/pagos.queries';

const FILE_PATTERN = /\.(pdf|jpe?g|png)$/i;
const schema = z.object({ observacion: z.string().trim().max(300, 'Máximo 300 caracteres') });

type Props = { factura: SolicitudFactura };

function Body({
  factura,
  open,
  onClose,
}: Props & { open: boolean; onClose: (uploaded: boolean) => void }) {
  const upload = useUploadFactura();
  const replacing = factura.archivoDisponible;
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const form = useForm({
    defaultValues: { observacion: replacing ? (factura.observacion ?? '') : '' },
    validators: { onChange: schema },
    onSubmit: ({ value }) => {
      if (!file) {
        setFileError('Elegí el archivo de la factura');
        return;
      }
      upload.mutate(
        { id: factura.id, archivo: file, observacion: value.observacion.trim() || null },
        {
          onSuccess: () => {
            notify.success(
              replacing ? 'Archivo de la factura reemplazado.' : 'Factura subida y solicitud gestionada.',
            );
            onClose(true);
          },
        },
      );
    },
  });

  const onPick = (picked: File | null) => {
    if (picked && !FILE_PATTERN.test(picked.name)) {
      setFile(null);
      setFileError('El archivo tiene que ser PDF, JPG o PNG');
      return;
    }
    setFile(picked);
    setFileError(null);
  };

  return (
    <FormModal
      open={open}
      title={replacing ? 'Reemplazar archivo de la factura' : 'Subir factura'}
      submitLabel={replacing ? 'Reemplazar archivo' : 'Subir factura'}
      maxWidth="xs"
      onClose={() => onClose(false)}
      onSubmit={() => form.handleSubmit()}
      pending={upload.isPending}
      error={upload.error}
    >
      <DialogContentText>
        {replacing
          ? `Elegí el archivo que va a reemplazar a la factura de ${factura.alumno}.`
          : `Subí la factura de ${factura.alumno}. La solicitud queda gestionada y el alumno recibe un mail con aviso.`}
      </DialogContentText>
      <Box>
        <Typography component="label" sx={{ display: 'block', mb: 0.5, fontSize: 13, fontWeight: 500 }}>
          Archivo de la factura
          <Typography component="span" aria-hidden sx={{ color: 'error.main', ml: 0.25 }}>
            *
          </Typography>
        </Typography>
        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          hidden
          onChange={(event) => onPick(event.target.files?.[0] ?? null)}
        />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Button size="small" variant="outlined" onClick={() => fileInput.current?.click()}>
            {file ? 'Cambiar archivo' : 'Elegir archivo'}
          </Button>
          <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
            {file ? file.name : 'PDF, JPG o PNG'}
          </Typography>
        </Box>
        {fileError && (
          <Typography role="alert" sx={{ mt: 0.5, fontSize: 12, color: 'error.main' }}>
            {fileError}
          </Typography>
        )}
      </Box>
      <form.Field name="observacion">
        {(field) => (
          <FormTextField field={field} label="Observación (opcional)" multiline rows={2} />
        )}
      </form.Field>
    </FormModal>
  );
}

/**
 * Sube o reemplaza la factura de una solicitud: `SubirFacturaDialog.call({ factura })` resuelve
 * `true` si se subió. Su Root se monta en la página.
 */
export const SubirFacturaDialog = createCallable<Props, boolean>(({ call, ...props }) => (
  <Body {...props} open={!call.ended} onClose={(uploaded) => call.end(uploaded)} />
), EXIT_ANIMATION_MS);
