import { BadRequestException } from '@nestjs/common';

export const ARANCEL_TIPOS = ['GRATUITA', 'MATRICULA', 'UNICO', 'CUOTAS', 'OTRA'] as const;
export type ArancelTipo = (typeof ARANCEL_TIPOS)[number];

export type Arancel = {
  tipo: ArancelTipo;
  nombre: string;
  importeMatricula: number;
  importeUnico: number;
  cantidadCuotas: number;
  importeCuota: number;
  diaVencimientoCuota: number | null;
};

export type Beca = { porcentaje: number | null; monto: number | null };

export type PlannedPayment = {
  numero: number;
  concepto: string;
  importe: number;
  vencimiento: string;
};

const DEFAULT_DUE_DAY = 10;

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

/** Reglas de consistencia de un arancel según su tipo. Un arancel gratuito no lleva importes. */
export function assertValidArancel(arancel: Arancel): void {
  const problems: string[] = [];
  const { tipo, importeMatricula, importeUnico, cantidadCuotas, importeCuota } = arancel;
  const amounts = [importeMatricula, importeUnico, importeCuota];
  if (amounts.some((amount) => amount < 0)) problems.push('Los importes no pueden ser negativos');

  if (tipo === 'GRATUITA' && (amounts.some((amount) => amount > 0) || cantidadCuotas > 0)) {
    problems.push('Una propuesta gratuita no lleva importes ni cuotas');
  }
  if (tipo === 'MATRICULA' && importeMatricula <= 0) problems.push('Indicá el importe de la matrícula');
  if (tipo === 'UNICO' && importeUnico <= 0) problems.push('Indicá el importe del arancel único');
  if (tipo === 'CUOTAS') {
    if (cantidadCuotas < 1) problems.push('Indicá la cantidad de cuotas');
    if (importeCuota <= 0) problems.push('Indicá el importe de la cuota');
  }
  if (tipo === 'OTRA' && importeMatricula + importeUnico + importeCuota * cantidadCuotas <= 0) {
    problems.push('Indicá al menos un importe');
  }
  if (arancel.diaVencimientoCuota !== null && (arancel.diaVencimientoCuota < 1 || arancel.diaVencimientoCuota > 28)) {
    problems.push('El día de vencimiento debe estar entre 1 y 28');
  }
  if (problems.length > 0) throw new BadRequestException(problems);
}

/**
 * Reparte el descuento de una beca entre los importes (porcentaje: a cada uno; monto fijo:
 * proporcional, con el resto en el último) sin que la suma de descuentos se pase del total.
 */
export function applyScholarship(amounts: number[], beca: Beca | null): number[] {
  if (!beca) return amounts;
  if (beca.porcentaje !== null) return amounts.map((amount) => round2(amount * (1 - beca.porcentaje! / 100)));

  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const discount = Math.min(beca.monto ?? 0, total);
  if (total === 0 || discount === 0) return amounts;
  let remaining = round2(discount);
  return amounts.map((amount, index) => {
    const share = index === amounts.length - 1 ? remaining : Math.min(round2((amount / total) * discount), amount, remaining);
    remaining = round2(remaining - share);
    return round2(amount - share);
  });
}

export const BECA_APLICA_A = ['TODO', 'MATRICULA', 'CUOTAS'] as const;
export type BecaAplicaA = (typeof BECA_APLICA_A)[number];

/** Descuento que decide quien evalúa una solicitud: porcentaje o monto fijo, y a qué partidas aplica. */
export type BecaDecision = { porcentaje: number | null; monto: number | null; aplicaA: BecaAplicaA };

/** Un descuento debe tener exactamente un criterio (porcentaje en (0,100] o monto > 0). */
export function assertValidBecaDecision(decision: BecaDecision): void {
  const hasPct = decision.porcentaje !== null;
  const hasAmount = decision.monto !== null;
  if (hasPct === hasAmount) throw new BadRequestException('Indicá un porcentaje o un monto de descuento (solo uno)');
  if (hasPct && (decision.porcentaje! <= 0 || decision.porcentaje! > 100)) throw new BadRequestException('El porcentaje debe ser mayor a 0 y hasta 100');
  if (hasAmount && decision.monto! <= 0) throw new BadRequestException('El monto de descuento debe ser mayor a 0');
}

/** Partidas a las que alcanza el descuento: matrícula (nº 0), cuotas y arancel único (resto) o todas. */
export function isCoveredBy(aplicaA: BecaAplicaA, numero: number): boolean {
  if (aplicaA === 'TODO') return true;
  return aplicaA === 'MATRICULA' ? numero === 0 : numero !== 0;
}

/** Aplica el descuento solo a las partidas cubiertas; las demás conservan su importe. */
export function applyBecaDecision<T extends { numero: number; importe: number }>(items: T[], decision: BecaDecision): T[] {
  const covered = items.filter((item) => isCoveredBy(decision.aplicaA, item.numero));
  const discounted = applyScholarship(
    covered.map((item) => item.importe),
    { porcentaje: decision.porcentaje, monto: decision.monto },
  );
  const byNumero = new Map(covered.map((item, index) => [item.numero, discounted[index]!]));
  return items.map((item) => (byNumero.has(item.numero) ? { ...item, importe: byNumero.get(item.numero)! } : item));
}

function addMonths(isoDate: string, months: number, day: number): string {
  const [year, month] = isoDate.split('-').map(Number);
  const target = new Date(Date.UTC(year!, month! - 1 + months, 1));
  const yyyy = target.getUTCFullYear();
  const mm = String(target.getUTCMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}-${String(day).padStart(2, '0')}`;
}

/**
 * Plan de pagos de una inscripción: matrícula y/o arancel único (vencen al inscribirse) y las cuotas
 * mensuales (la primera en el mes de inicio de la edición). Las partidas que quedan en 0 por una
 * beca total no se generan.
 */
export function buildPaymentPlan(
  arancel: Arancel | null,
  beca: Beca | null,
  enrollmentDate: string,
  editionStart: string,
): PlannedPayment[] {
  if (!arancel || arancel.tipo === 'GRATUITA') return [];

  const draft: PlannedPayment[] = [];

  if (arancel.importeMatricula > 0) {
    draft.push({ numero: 0, concepto: 'Matrícula', importe: arancel.importeMatricula, vencimiento: enrollmentDate });
  }
  if (arancel.importeUnico > 0) {
    draft.push({ numero: -1, concepto: 'Arancel', importe: arancel.importeUnico, vencimiento: enrollmentDate });
  }
  const dueDay = arancel.diaVencimientoCuota ?? DEFAULT_DUE_DAY;
  for (let installment = 1; installment <= arancel.cantidadCuotas; installment += 1) {
    draft.push({
      numero: installment,
      concepto: `Cuota ${installment} de ${arancel.cantidadCuotas}`,
      importe: arancel.importeCuota,
      vencimiento: addMonths(editionStart, installment - 1, dueDay),
    });
  }

  const discounted = applyScholarship(
    draft.map((item) => item.importe),
    beca,
  );
  return draft
    .map((item, index) => ({ ...item, importe: discounted[index]! }))
    .filter((item) => item.importe > 0);
}
