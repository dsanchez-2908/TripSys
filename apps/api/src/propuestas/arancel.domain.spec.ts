import { describe, expect, it } from 'vitest';
import { type Arancel, applyBecaDecision, applyScholarship, assertValidArancel, assertValidBecaDecision, buildPaymentPlan } from './arancel.domain.js';

const gratuita: Arancel = { tipo: 'GRATUITA', nombre: 'Gratuita', importeMatricula: 0, importeUnico: 0, cantidadCuotas: 0, importeCuota: 0, diaVencimientoCuota: null };
const cuotas: Arancel = { tipo: 'CUOTAS', nombre: 'Especialización', importeMatricula: 50_000, importeUnico: 0, cantidadCuotas: 3, importeCuota: 100_000, diaVencimientoCuota: 10 };

describe('assertValidArancel', () => {
  it('acepta un arancel de cuotas completo y una propuesta gratuita', () => {
    expect(() => assertValidArancel(cuotas)).not.toThrow();
    expect(() => assertValidArancel(gratuita)).not.toThrow();
  });

  it('rechaza importes en una propuesta gratuita y cuotas sin importe', () => {
    expect(() => assertValidArancel({ ...gratuita, importeUnico: 10 })).toThrow();
    expect(() => assertValidArancel({ ...cuotas, importeCuota: 0 })).toThrow();
    expect(() => assertValidArancel({ ...cuotas, diaVencimientoCuota: 31 })).toThrow();
  });
});

describe('buildPaymentPlan', () => {
  it('no genera pagos para una propuesta gratuita o sin arancel', () => {
    expect(buildPaymentPlan(gratuita, null, '2026-03-01', '2026-03-15')).toEqual([]);
    expect(buildPaymentPlan(null, null, '2026-03-01', '2026-03-15')).toEqual([]);
  });

  it('arma matrícula al inscribirse y cuotas mensuales desde el mes de inicio', () => {
    const plan = buildPaymentPlan(cuotas, null, '2026-02-20', '2026-03-15');
    expect(plan.map((item) => [item.numero, item.importe, item.vencimiento])).toEqual([
      [0, 50_000, '2026-02-20'],
      [1, 100_000, '2026-03-10'],
      [2, 100_000, '2026-04-10'],
      [3, 100_000, '2026-05-10'],
    ]);
  });

  it('cruza el año al calcular los vencimientos', () => {
    const plan = buildPaymentPlan({ ...cuotas, importeMatricula: 0, cantidadCuotas: 3 }, null, '2026-11-01', '2026-11-20');
    expect(plan.map((item) => item.vencimiento)).toEqual(['2026-11-10', '2026-12-10', '2027-01-10']);
  });

  it('aplica la beca y omite las partidas que quedan en cero', () => {
    const half = buildPaymentPlan(cuotas, { porcentaje: 50, monto: null }, '2026-02-20', '2026-03-15');
    expect(half.map((item) => item.importe)).toEqual([25_000, 50_000, 50_000, 50_000]);
    expect(buildPaymentPlan(cuotas, { porcentaje: 100, monto: null }, '2026-02-20', '2026-03-15')).toEqual([]);
  });
});

describe('applyScholarship', () => {
  it('reparte un monto fijo sin pasarse del total ni perder centavos', () => {
    const result = applyScholarship([100, 100, 100], { porcentaje: null, monto: 100 });
    expect(result.reduce((sum, amount) => sum + amount, 0)).toBeCloseTo(200, 2);
  });

  it('un descuento mayor al total deja todo en cero', () => {
    expect(applyScholarship([100, 50], { porcentaje: null, monto: 1_000 })).toEqual([0, 0]);
  });
});

describe('descuento por beca evaluada', () => {
  const partidas = [
    { numero: 0, importe: 50_000 },
    { numero: 1, importe: 100_000 },
    { numero: 2, importe: 100_000 },
  ];

  it('un porcentaje sobre todas las partidas', () => {
    const result = applyBecaDecision(partidas, { porcentaje: 50, monto: null, aplicaA: 'TODO' });
    expect(result.map((item) => item.importe)).toEqual([25_000, 50_000, 50_000]);
  });

  it('solo la matrícula o solo las cuotas', () => {
    expect(applyBecaDecision(partidas, { porcentaje: 100, monto: null, aplicaA: 'MATRICULA' }).map((item) => item.importe)).toEqual([0, 100_000, 100_000]);
    expect(applyBecaDecision(partidas, { porcentaje: 20, monto: null, aplicaA: 'CUOTAS' }).map((item) => item.importe)).toEqual([50_000, 80_000, 80_000]);
  });

  it('un monto fijo se reparte sin pasarse del total cubierto', () => {
    const result = applyBecaDecision(partidas, { porcentaje: null, monto: 1_000_000, aplicaA: 'CUOTAS' });
    expect(result.map((item) => item.importe)).toEqual([50_000, 0, 0]);
  });

  it('exige exactamente un criterio válido', () => {
    expect(() => assertValidBecaDecision({ porcentaje: 10, monto: null, aplicaA: 'TODO' })).not.toThrow();
    expect(() => assertValidBecaDecision({ porcentaje: null, monto: 5000, aplicaA: 'TODO' })).not.toThrow();
    expect(() => assertValidBecaDecision({ porcentaje: null, monto: null, aplicaA: 'TODO' })).toThrow();
    expect(() => assertValidBecaDecision({ porcentaje: 10, monto: 5000, aplicaA: 'TODO' })).toThrow();
    expect(() => assertValidBecaDecision({ porcentaje: 101, monto: null, aplicaA: 'TODO' })).toThrow();
    expect(() => assertValidBecaDecision({ porcentaje: 0, monto: null, aplicaA: 'TODO' })).toThrow();
  });
});
