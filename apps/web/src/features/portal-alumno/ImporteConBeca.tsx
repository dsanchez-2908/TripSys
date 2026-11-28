import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { StateChip } from '../../components/StateChip';
import { formatMoney } from '../../lib/format';

/** "Beca 50%" cuando el descuento es un porcentaje redondo; si no, el monto descontado. */
export function becaChipLabel(importe: number, importeOriginal: number): string {
  const descuento = importeOriginal - importe;
  const porcentaje = importeOriginal > 0 ? (descuento / importeOriginal) * 100 : 0;
  return Math.abs(porcentaje - Math.round(porcentaje)) < 0.05
    ? `Beca ${Math.round(porcentaje)}%`
    : `Beca −${formatMoney(descuento)}`;
}

type ImporteConBecaProps = {
  importe: number;
  /** Importe antes de la beca; null si no hubo descuento (se muestra solo el importe). */
  importeOriginal: number | null;
  align?: 'start' | 'end';
  bold?: boolean;
};

/** Importe de una cuota o un pago: con beca, el original tachado, el importe con descuento y un chip. */
export function ImporteConBeca({ importe, importeOriginal, align = 'start', bold = false }: ImporteConBecaProps) {
  const weight = bold ? 600 : 400;
  if (importeOriginal === null || importeOriginal === importe) {
    return <Typography component="span" sx={{ fontWeight: weight }}>{formatMoney(importe)}</Typography>;
  }

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: align === 'end' ? 'flex-end' : 'flex-start',
        columnGap: 0.75,
        rowGap: 0.25,
      }}
    >
      <Typography
        component="s"
        sx={{ fontSize: '0.85em', color: 'text.secondary', textDecorationThickness: '1px' }}
      >
        {formatMoney(importeOriginal)}
      </Typography>
      <Typography component="span" sx={{ fontWeight: weight === 400 ? 500 : weight }}>
        {formatMoney(importe)}
      </Typography>
      <StateChip tone="success" label={becaChipLabel(importe, importeOriginal)} />
    </Box>
  );
}
