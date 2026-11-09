import { describe, expect, it } from 'vitest';
import { acceptsEnrollment, assertEdicionDates, assertTransition, canTransition } from './edicion.domain.js';

describe('estados de una edición', () => {
  it('permite el recorrido normal y la cancelación', () => {
    expect(canTransition('BORRADOR', 'ABIERTA')).toBe(true);
    expect(canTransition('ABIERTA', 'EN_CURSO')).toBe(true);
    expect(canTransition('EN_CURSO', 'FINALIZADA')).toBe(true);
    expect(canTransition('ABIERTA', 'CANCELADA')).toBe(true);
  });

  it('no permite salir de un estado terminal ni saltear pasos', () => {
    expect(canTransition('FINALIZADA', 'ABIERTA')).toBe(false);
    expect(canTransition('CANCELADA', 'BORRADOR')).toBe(false);
    expect(canTransition('BORRADOR', 'EN_CURSO')).toBe(false);
    expect(() => assertTransition('FINALIZADA', 'ABIERTA')).toThrow();
  });
});

describe('acceptsEnrollment', () => {
  const edicion = { estado: 'ABIERTA' as const, inscripcionDesde: '2026-02-01', inscripcionHasta: '2026-03-01' };

  it('acepta inscripciones solo abierta y dentro de la ventana de fechas', () => {
    expect(acceptsEnrollment(edicion, '2026-02-15')).toBe(true);
    expect(acceptsEnrollment(edicion, '2026-03-01')).toBe(true);
    expect(acceptsEnrollment(edicion, '2026-03-02')).toBe(false);
    expect(acceptsEnrollment(edicion, '2026-01-31')).toBe(false);
    expect(acceptsEnrollment({ ...edicion, estado: 'BORRADOR' }, '2026-02-15')).toBe(false);
  });
});

describe('assertEdicionDates', () => {
  const valid = { inicio: '2026-03-10', fin: '2026-06-30', inscripcionDesde: '2026-02-01', inscripcionHasta: '2026-03-05', cupoMaximo: 30 };

  it('acepta fechas coherentes y rechaza las incoherentes', () => {
    expect(() => assertEdicionDates(valid)).not.toThrow();
    expect(() => assertEdicionDates({ ...valid, fin: '2026-03-01' })).toThrow();
    expect(() => assertEdicionDates({ ...valid, inscripcionHasta: '2026-01-01' })).toThrow();
  });
});
