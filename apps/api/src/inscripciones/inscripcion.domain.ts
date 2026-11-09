export const INSCRIPCION_ESTADOS = ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA', 'FINALIZADA', 'INCOMPLETA', 'CANCELADA'] as const;
export type InscripcionEstado = (typeof INSCRIPCION_ESTADOS)[number];

/** Estados que ocupan un lugar del cupo. */
export const SEAT_STATES: readonly InscripcionEstado[] = ['PENDIENTE_PAGO', 'CONFIRMADA'];
/** Estados de una inscripción "viva" (no cerrada ni cancelada). */
export const LIVE_STATES: readonly InscripcionEstado[] = ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA'];

export type CuotaEstado = 'PENDIENTE' | 'PAGADA' | 'ANULADA';
export type CuotaCondicion = 'PAGADA' | 'AL_DIA' | 'EN_GRACIA' | 'VENCIDA' | 'ANULADA';

export type CuotaBasica = { numero: number; estado: CuotaEstado; vencimiento: string; importe: number };

export function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year!, month! - 1, day! + days)).toISOString().slice(0, 10);
}

/**
 * Situación de una cuota frente a la tolerancia de pago: hasta el vencimiento está al día, después
 * tiene `toleranceDays` de gracia y pasado ese plazo sin pago queda vencida.
 */
export function cuotaCondicion(cuota: Pick<CuotaBasica, 'estado' | 'vencimiento'>, today: string, toleranceDays: number): CuotaCondicion {
  if (cuota.estado === 'PAGADA') return 'PAGADA';
  if (cuota.estado === 'ANULADA') return 'ANULADA';
  if (today <= cuota.vencimiento) return 'AL_DIA';
  return today <= addDays(cuota.vencimiento, toleranceDays) ? 'EN_GRACIA' : 'VENCIDA';
}

/** La cursada se habilita con la inscripción confirmada y se deshabilita si alguna cuota pasó su tolerancia sin pago. */
export function isCursadaHabilitada(
  estado: InscripcionEstado,
  cuotas: Pick<CuotaBasica, 'estado' | 'vencimiento'>[],
  today: string,
  toleranceDays: number,
): boolean {
  if (estado !== 'CONFIRMADA') return false;
  return !cuotas.some((cuota) => cuotaCondicion(cuota, today, toleranceDays) === 'VENCIDA');
}

/** Primera partida del plan (la que se paga al inscribirse): su pago aprobado confirma la inscripción. */
export function firstInstallment<T extends Pick<CuotaBasica, 'numero' | 'vencimiento' | 'estado'>>(cuotas: T[]): T | null {
  const active = cuotas.filter((cuota) => cuota.estado !== 'ANULADA');
  if (active.length === 0) return null;
  return [...active].sort((a, b) => a.vencimiento.localeCompare(b.vencimiento) || a.numero - b.numero)[0]!;
}

/** Una inscripción con arancel se confirma solo cuando su primera partida está pagada; sin arancel se confirma directo. */
export function shouldConfirm(cuotas: Pick<CuotaBasica, 'numero' | 'vencimiento' | 'estado'>[]): boolean {
  const first = firstInstallment(cuotas);
  return first === null || first.estado === 'PAGADA';
}

export function reservationExpiry(now: Date, days: number): Date | null {
  if (days <= 0) return null;
  return new Date(now.getTime() + days * 86_400_000);
}

export function isReservationExpired(reservaVence: Date | null, now: Date): boolean {
  return reservaVence !== null && reservaVence.getTime() <= now.getTime();
}
