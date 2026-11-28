import Box from '@mui/material/Box';
import { StateChip } from '../../components/StateChip';
import { formatMoney } from '../../lib/format';
import { becaChipLabel } from './becas.format';

type BecaImporteProps = {
  importe: number;
  /** Importe antes de la beca; null si no hubo descuento. */
  importeOriginal: number | null;
  align?: 'left' | 'right';
};

/** Importe con descuento: original tachado + importe final + chip «Beca 50%». Sin beca, solo el importe. */
export function BecaImporte({ importe, importeOriginal, align = 'left' }: BecaImporteProps) {
  if (importeOriginal === null || importeOriginal === importe) return <>{formatMoney(importe)}</>;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: align === 'right' ? 'flex-end' : 'flex-start',
        gap: 0.75,
      }}
    >
      <Box
        component="s"
        sx={{ color: 'text.secondary', fontSize: '0.85em' }}
        aria-label={`Importe original ${formatMoney(importeOriginal)}`}
      >
        {formatMoney(importeOriginal)}
      </Box>
      <Box component="span" sx={{ fontWeight: 600 }}>
        {formatMoney(importe)}
      </Box>
      <StateChip tone="info" label={becaChipLabel(importe, importeOriginal)} />
    </Box>
  );
}
