/** Motivo con el que el sistema bloquea a un usuario que no cambió su clave provisoria a tiempo. */
export const BLOCK_REASON_PROVISIONAL_EXPIRED = 'PLAZO_CLAVE_VENCIDO';

/** Fecha límite para elegir la clave definitiva (`null` = sin plazo, p. ej. horas en 0). */
export function provisionalDeadline(now: Date, hours: number): Date | null {
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return new Date(now.getTime() + hours * 3_600_000);
}

/** Vence cuando el usuario sigue con clave provisoria y ya pasó su fecha límite. Sin fecha no vence. */
export function isProvisionalExpired(mustChangePassword: boolean, deadline: Date | null, now: Date): boolean {
  return mustChangePassword && deadline !== null && deadline.getTime() <= now.getTime();
}
