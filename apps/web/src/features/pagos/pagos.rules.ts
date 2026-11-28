import type { Role } from '../../api/me';
import type { Pago } from '../../api/pagos';

/** Aprobar/rechazar: Administración y Contaduría, y solo mientras el pago está pendiente. */
export function canValidatePago(role: Role, pago: Pick<Pago, 'estado'>): boolean {
  return (role === 'ADMINISTRADOR' || role === 'CONTADURIA') && pago.estado === 'PENDIENTE';
}

/** Registro manual y gestión de facturas: Administración y Contaduría. */
export const canOperatePagos = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'CONTADURIA';

const CONSULTA_BASES = {
  ADMINISTRADOR: '/admin',
  SUPERVISOR: '/supervisor',
  CONTADURIA: '/contaduria',
} as const;

/** Ruta de la consulta avanzada de pagos en el portal del rol (las tres tienen la misma forma). */
export function consultaPagosTo(role: Role): '/admin/consulta-pagos' {
  const base = CONSULTA_BASES[role as keyof typeof CONSULTA_BASES] ?? '/admin';
  return `${base}/consulta-pagos` as '/admin/consulta-pagos';
}
