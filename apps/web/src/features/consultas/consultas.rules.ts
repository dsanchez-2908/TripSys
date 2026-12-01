import type { Consulta } from '../../api/consultas';
import type { Role } from '../../api/me';

/** Responder y descartar consultas: Administración y Supervisión. */
export const canManageConsultas = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

/** Se responde una pendiente o se corrige una ya respondida; una descartada no admite respuesta. */
export const puedeResponder = (consulta: Pick<Consulta, 'estado'>): boolean =>
  consulta.estado !== 'DESCARTADA';

/** Descartar modera una consulta que todavía no fue descartada. */
export const puedeDescartar = (consulta: Pick<Consulta, 'estado'>): boolean =>
  consulta.estado !== 'DESCARTADA';

export const MAX_RESPUESTA = 4000;

/** Texto corto para la grilla. */
export function truncate(text: string, max = 100): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}
