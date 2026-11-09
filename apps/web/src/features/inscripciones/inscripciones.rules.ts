import type { Role } from '../../api/me';
import type { Inscripcion } from '../../api/inscripciones';

/** Alta manual, cancelación, cierre y manejo de componentes: solo Administración. */
export const canManageInscripciones = (role: Role): boolean => role === 'ADMINISTRADOR';

/** Los componentes elegidos los ven Administración y Supervisión (Contaduría no tiene acceso). */
export const canSeeComponentes = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

const LIVE: Inscripcion['estado'][] = ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA'];

export const canCancel = (inscripcion: Pick<Inscripcion, 'estado'>): boolean =>
  LIVE.includes(inscripcion.estado);

/** Cerrar (Finalizada / Incompleta) solo tiene sentido con una inscripción confirmada. */
export const canClose = (inscripcion: Pick<Inscripcion, 'estado'>): boolean =>
  inscripcion.estado === 'CONFIRMADA';
