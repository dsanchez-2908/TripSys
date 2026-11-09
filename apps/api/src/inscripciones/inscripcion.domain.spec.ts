import { describe, expect, it } from 'vitest';
import {
  addDays,
  cuotaCondicion,
  firstInstallment,
  isCursadaHabilitada,
  isReservationExpired,
  reservationExpiry,
  shouldConfirm,
} from './inscripcion.domain.js';

const cuota = (numero: number, vencimiento: string, estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA' = 'PENDIENTE') => ({ numero, vencimiento, estado, importe: 100 });

describe('tolerancia de pago en cuotas', () => {
  const septiembre = cuota(7, '2026-09-10');

  it('hasta el vencimiento la cuota está al día', () => {
    expect(cuotaCondicion(septiembre, '2026-09-10', 5)).toBe('AL_DIA');
  });

  it('pasado el vencimiento rige la tolerancia (días de gracia)', () => {
    expect(cuotaCondicion(septiembre, '2026-09-11', 5)).toBe('EN_GRACIA');
    expect(cuotaCondicion(septiembre, '2026-09-15', 5)).toBe('EN_GRACIA');
  });

  it('vencida la tolerancia sin pago, queda vencida', () => {
    expect(cuotaCondicion(septiembre, '2026-09-16', 5)).toBe('VENCIDA');
  });

  it('una cuota pagada o anulada nunca vence', () => {
    expect(cuotaCondicion(cuota(7, '2026-01-10', 'PAGADA'), '2026-12-01', 5)).toBe('PAGADA');
    expect(cuotaCondicion(cuota(7, '2026-01-10', 'ANULADA'), '2026-12-01', 5)).toBe('ANULADA');
  });

  it('con tolerancia 0 vence al día siguiente', () => {
    expect(cuotaCondicion(septiembre, '2026-09-11', 0)).toBe('VENCIDA');
  });

  it('la cursada se deshabilita al pasar la tolerancia y se rehabilita al pagar', () => {
    const pendiente = [cuota(1, '2026-03-10', 'PAGADA'), cuota(2, '2026-09-10')];
    expect(isCursadaHabilitada('CONFIRMADA', pendiente, '2026-09-14', 5)).toBe(true);
    expect(isCursadaHabilitada('CONFIRMADA', pendiente, '2026-09-16', 5)).toBe(false);
    const pagada = [cuota(1, '2026-03-10', 'PAGADA'), cuota(2, '2026-09-10', 'PAGADA')];
    expect(isCursadaHabilitada('CONFIRMADA', pagada, '2026-09-16', 5)).toBe(true);
  });

  it('sin inscripción confirmada no hay cursada', () => {
    expect(isCursadaHabilitada('PENDIENTE_PAGO', [], '2026-03-01', 5)).toBe(false);
    expect(isCursadaHabilitada('LISTA_ESPERA', [], '2026-03-01', 5)).toBe(false);
    expect(isCursadaHabilitada('CANCELADA', [], '2026-03-01', 5)).toBe(false);
  });
});

describe('confirmación de la inscripción', () => {
  it('una inscripción sin arancel se confirma directo', () => {
    expect(shouldConfirm([])).toBe(true);
    expect(shouldConfirm([cuota(1, '2026-03-10', 'ANULADA')])).toBe(true);
  });

  it('con arancel solo se confirma con la primera partida pagada', () => {
    expect(shouldConfirm([cuota(0, '2026-02-20'), cuota(1, '2026-03-10')])).toBe(false);
    expect(shouldConfirm([cuota(0, '2026-02-20', 'PAGADA'), cuota(1, '2026-03-10')])).toBe(true);
    expect(shouldConfirm([cuota(0, '2026-02-20'), cuota(1, '2026-03-10', 'PAGADA')])).toBe(false);
  });

  it('la primera partida es la de menor vencimiento', () => {
    expect(firstInstallment([cuota(2, '2026-04-10'), cuota(1, '2026-03-10')])?.numero).toBe(1);
  });
});

describe('reserva de lugar', () => {
  const now = new Date('2026-03-10T12:00:00Z');

  it('vence a los días configurados y 0 significa sin vencimiento', () => {
    expect(reservationExpiry(now, 3)?.toISOString()).toBe('2026-03-13T12:00:00.000Z');
    expect(reservationExpiry(now, 0)).toBeNull();
  });

  it('está vencida cuando se alcanza la fecha límite', () => {
    expect(isReservationExpired(new Date('2026-03-13T12:00:00Z'), new Date('2026-03-13T12:00:00Z'))).toBe(true);
    expect(isReservationExpired(new Date('2026-03-13T12:00:00Z'), new Date('2026-03-12T12:00:00Z'))).toBe(false);
    expect(isReservationExpired(null, now)).toBe(false);
  });

  it('suma días entre meses y años', () => {
    expect(addDays('2026-12-30', 5)).toBe('2027-01-04');
  });
});
