import { describe, expect, it } from 'vitest';
import { pagosToCsv } from './pagos-csv.js';
import type { Pago } from './pagos.repository.js';

const pago = (overrides: Partial<Pago>): Pago =>
  ({
    fecha: '2026-03-10',
    alumno: 'Pérez, Ana',
    dni: '30111222',
    propuesta: 'Hotelería',
    edicion: 'Marzo 2026',
    concepto: 'Cuota 1',
    medioPago: 'Transferencia',
    importe: 1500.5,
    estado: 'APROBADO',
    registradoManual: false,
    solicitaFactura: true,
    facturaEstado: 'PENDIENTE',
    validadoPor: null,
    validacionAt: null,
    motivoRechazo: null,
    ...overrides,
  }) as Pago;

describe('pagosToCsv', () => {
  it('genera encabezado y filas separadas por punto y coma', () => {
    const [header, row] = pagosToCsv([pago({})]).replace('\uFEFF', '').split('\r\n');
    expect(header!.split(';')).toHaveLength(15);
    expect(row).toContain('Pérez, Ana');
    expect(row).toContain('1500.5');
  });

  it('escapa comillas, separadores y fórmulas', () => {
    const csv = pagosToCsv([pago({ alumno: '=HYPERLINK("x");y', concepto: 'a\nb' })]);
    expect(csv).toContain(`"'=HYPERLINK(""x"");y"`);
    expect(csv).toContain('"a\nb"');
  });
});
