import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { ExternalLink } from 'lucide-react';
import { comprobanteUrl } from '../../api/pagos';

const IMAGE_EXTENSIONS = /\.(png|jpe?g|gif|webp|bmp)$/i;
const PDF_EXTENSION = /\.pdf$/i;

/** Muestra el comprobante inline (PDF o imagen); otros formatos se abren en una pestaña nueva. */
export function ComprobanteViewer({ pagoId, nombre }: { pagoId: number; nombre: string | null }) {
  const url = comprobanteUrl(pagoId);
  const name = nombre ?? 'comprobante';

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
        <Typography noWrap sx={{ fontSize: 13, color: 'text.secondary' }}>
          {name}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          component="a"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          startIcon={<ExternalLink size={14} />}
        >
          Abrir
        </Button>
      </Box>
      {IMAGE_EXTENSIONS.test(name) ? (
        <Box
          component="img"
          src={url}
          alt={`Comprobante ${name}`}
          sx={{ width: '100%', maxHeight: 520, objectFit: 'contain', border: 1, borderColor: 'divider', borderRadius: '10px', bgcolor: 'background.paper' }}
        />
      ) : PDF_EXTENSION.test(name) ? (
        <Box
          component="iframe"
          src={url}
          title={`Comprobante ${name}`}
          sx={{ width: '100%', height: 520, border: 1, borderColor: 'divider', borderRadius: '10px' }}
        />
      ) : (
        <Typography sx={{ fontSize: 13 }}>
          Este formato no se puede previsualizar: usá «Abrir» para verlo o descargarlo.
        </Typography>
      )}
    </Box>
  );
}
