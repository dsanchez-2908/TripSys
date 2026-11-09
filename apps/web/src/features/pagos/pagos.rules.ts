import type { Role } from '../../api/me';
import type { Pago } from '../../api/pagos';

/** Aprobar/rechazar: Administración y Contaduría, y solo mientras el pago está pendiente. */
export function canValidatePago(role: Role, pago: Pick<Pago, 'estado'>): boolean {
  return (role === 'ADMINISTRADOR' || role === 'CONTADURIA') && pago.estado === 'PENDIENTE';
}

/** Registro manual y gestión de facturas: Administración y Contaduría. */
export const canOperatePagos = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'CONTADURIA';
