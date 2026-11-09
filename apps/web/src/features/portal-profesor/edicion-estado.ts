import type { Tone } from '../../components/StateChip';

export const EDICION_BADGES: Record<string, { label: string; tone: Tone }> = {
  BORRADOR: { label: 'Borrador', tone: 'neutral' },
  ABIERTA: { label: 'Inscripción abierta', tone: 'info' },
  EN_CURSO: { label: 'En curso', tone: 'success' },
  FINALIZADA: { label: 'Finalizada', tone: 'neutral' },
  CANCELADA: { label: 'Cancelada', tone: 'error' },
};

export function edicionBadge(estado: string): { label: string; tone: Tone } {
  return EDICION_BADGES[estado] ?? { label: estado, tone: 'neutral' };
}
