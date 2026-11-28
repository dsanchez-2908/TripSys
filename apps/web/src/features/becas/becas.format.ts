import type { BecaAplicaA, SolicitudBecaResumen } from '../../api/inscripciones';
import { formatMoney } from '../../lib/format';

export const APLICA_A_LABELS: Record<BecaAplicaA, string> = {
  TODO: 'Todos los pagos pendientes',
  MATRICULA: 'Solo la matrícula',
  CUOTAS: 'Solo las cuotas',
};

type Descuento = Pick<SolicitudBecaResumen, 'porcentaje' | 'monto'>;

/** «50%» o «$ 1.500,00», según cómo se aprobó la beca. */
export function descuentoLabel({ porcentaje, monto }: Descuento): string | null {
  if (porcentaje !== null) return `${porcentaje}%`;
  if (monto !== null) return formatMoney(monto);
  return null;
}

/** Texto del chip a partir de los importes: «Beca 50%» si el descuento es un porcentaje redondo. */
export function becaChipLabel(importe: number, importeOriginal: number): string {
  if (importeOriginal <= 0) return 'Beca';
  const descuento = importeOriginal - importe;
  const pct = (descuento / importeOriginal) * 100;
  return Math.abs(pct - Math.round(pct)) < 0.05
    ? `Beca ${Math.round(pct)}%`
    : `Beca −${formatMoney(descuento)}`;
}
