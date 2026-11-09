import type { Role } from '../../api/me';

export type BackofficeRole = Extract<Role, 'ADMINISTRADOR' | 'SUPERVISOR' | 'CONTADURIA'>;

export type DetailSection = 'alumnos' | 'propuestas' | 'ediciones' | 'asistencia';

const BASES = {
  ADMINISTRADOR: '/admin',
  SUPERVISOR: '/supervisor',
  CONTADURIA: '/contaduria',
} as const;

export const isAdmin = (role: Role): boolean => role === 'ADMINISTRADOR';

/** Admin y Contaduría validan pagos; Supervisión solo consulta. */
export const canValidatePayments = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'CONTADURIA';

type DetailTo =
  | '/admin/alumnos/$id'
  | '/admin/propuestas/$id'
  | '/admin/ediciones/$id'
  | '/admin/asistencia/$id';

/**
 * Ruta de detalle de la sección en el portal del rol. Las tres rutas tienen la misma forma
 * (`$id`), por eso alcanza con un cast al tipo de las de admin.
 */
export function detailTo(role: Role, section: DetailSection): DetailTo {
  const base = BASES[role as BackofficeRole] ?? '/admin';
  return `${base}/${section}/$id` as DetailTo;
}

type ListTo = '/admin/alumnos' | '/admin/ediciones' | '/admin/inscripciones' | '/admin/pagos';

export function listTo(role: Role, section: 'alumnos' | 'ediciones' | 'inscripciones' | 'pagos'): ListTo {
  const base = BASES[role as BackofficeRole] ?? '/admin';
  return `${base}/${section}` as ListTo;
}
