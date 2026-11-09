import type { Role } from '../../api/me';
import type { EdicionEstado } from '../../api/ediciones';

/** Alta, edición, cambio de estado, arancel, ofertas y cronograma: solo Administración. */
export const canManageEdiciones = (role: Role): boolean => role === 'ADMINISTRADOR';

/** Arancel, componentes, cronograma y asistencia de la edición: Administración y Supervisión. */
export const canSeeEdicionDetalle = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

/** Transiciones válidas (espejo de la regla del API; el API sigue siendo quien decide). */
const TRANSITIONS: Record<EdicionEstado, EdicionEstado[]> = {
  BORRADOR: ['ABIERTA', 'CANCELADA'],
  ABIERTA: ['BORRADOR', 'EN_CURSO', 'CANCELADA'],
  EN_CURSO: ['FINALIZADA', 'CANCELADA'],
  FINALIZADA: [],
  CANCELADA: [],
};

export const nextEstados = (estado: EdicionEstado): EdicionEstado[] => TRANSITIONS[estado];

export const TRANSITION_LABELS: Record<EdicionEstado, string> = {
  BORRADOR: 'Volver a borrador',
  ABIERTA: 'Abrir inscripción',
  EN_CURSO: 'Pasar a en curso',
  FINALIZADA: 'Finalizar',
  CANCELADA: 'Cancelar edición',
};

export const TRANSITION_WARNINGS: Partial<Record<EdicionEstado, string>> = {
  ABIERTA: 'La edición necesita un arancel (propio o de la propuesta) para abrirse.',
  CANCELADA: 'Se cancelan todas las inscripciones de la edición y no se puede revertir.',
  FINALIZADA: 'La edición pasa a finalizada y no se puede revertir.',
};

export const edicionEditable = (estado: EdicionEstado): boolean =>
  estado !== 'FINALIZADA' && estado !== 'CANCELADA';
