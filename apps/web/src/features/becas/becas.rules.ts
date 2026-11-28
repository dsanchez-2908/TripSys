import type { Role } from '../../api/me';
import type { BecaAplicaA, Cuota } from '../../api/inscripciones';
import type { SolicitudBeca } from '../../api/becas';

/** Evaluar solicitudes de beca (aprobar o rechazar): Administración y Supervisión. */
export const canEvaluateBecas = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

/** Solo una solicitud pendiente se puede evaluar. */
export const isEvaluable = (solicitud: Pick<SolicitudBeca, 'estado'>): boolean =>
  solicitud.estado === 'PENDIENTE';

export type BecaCriterio = { porcentaje: number | null; monto: number | null; aplicaA: BecaAplicaA };

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

/** Matrícula es la cuota nº 0; las cuotas y el arancel único, el resto (igual que el API). */
const isCovered = (aplicaA: BecaAplicaA, numero: number): boolean =>
  aplicaA === 'TODO' ? true : aplicaA === 'MATRICULA' ? numero === 0 : numero !== 0;

/**
 * Reparto del descuento (espejo de `applyScholarship` del API): el porcentaje se aplica a cada
 * importe; el monto fijo se reparte en proporción y el resto cae en el último, sin superar el total.
 */
function discountAmounts(amounts: number[], { porcentaje, monto }: Pick<BecaCriterio, 'porcentaje' | 'monto'>) {
  if (porcentaje !== null) return amounts.map((amount) => round2(amount * (1 - porcentaje / 100)));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const discount = Math.min(monto ?? 0, total);
  if (total === 0 || discount === 0) return amounts;
  let remaining = round2(discount);
  return amounts.map((amount, index) => {
    const share =
      index === amounts.length - 1
        ? remaining
        : Math.min(round2((amount / total) * discount), amount, remaining);
    remaining = round2(remaining - share);
    return round2(amount - share);
  });
}

export type CuotaPreview = {
  id: number;
  concepto: string;
  vencimiento: string;
  actual: number;
  nuevo: number;
  alcanzada: boolean;
};

/** Cómo quedarían las cuotas pendientes con el descuento (el API recalcula al aprobar). */
export function previewBeca(cuotas: Cuota[], criterio: BecaCriterio): CuotaPreview[] {
  const pendientes = cuotas.filter((cuota) => cuota.estado === 'PENDIENTE');
  const covered = pendientes.filter((cuota) => isCovered(criterio.aplicaA, cuota.numero));
  const discounted = discountAmounts(
    covered.map((cuota) => cuota.importe),
    criterio,
  );
  const byId = new Map(covered.map((cuota, index) => [cuota.id, discounted[index]]));
  return pendientes.map((cuota) => ({
    id: cuota.id,
    concepto: cuota.concepto,
    vencimiento: cuota.vencimiento,
    actual: cuota.importe,
    nuevo: byId.get(cuota.id) ?? cuota.importe,
    alcanzada: byId.has(cuota.id),
  }));
}
