import { BadRequestException } from '@nestjs/common';

export const EDICION_ESTADOS = ['BORRADOR', 'ABIERTA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA'] as const;
export type EdicionEstado = (typeof EDICION_ESTADOS)[number];

const TRANSITIONS: Record<EdicionEstado, readonly EdicionEstado[]> = {
  BORRADOR: ['ABIERTA', 'CANCELADA'],
  ABIERTA: ['BORRADOR', 'EN_CURSO', 'CANCELADA'],
  EN_CURSO: ['FINALIZADA', 'CANCELADA'],
  FINALIZADA: [],
  CANCELADA: [],
};

export function canTransition(from: EdicionEstado, to: EdicionEstado): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: EdicionEstado, to: EdicionEstado): void {
  if (!canTransition(from, to)) {
    throw new BadRequestException(`Una edición ${from} no puede pasar a ${to}`);
  }
}

/** Las inscripciones (alta, reserva, lista de espera) solo se aceptan con la edición ABIERTA y dentro de la ventana de fechas. */
export function acceptsEnrollment(
  edicion: { estado: EdicionEstado; inscripcionDesde: string; inscripcionHasta: string },
  today: string,
): boolean {
  return edicion.estado === 'ABIERTA' && today >= edicion.inscripcionDesde && today <= edicion.inscripcionHasta;
}

export function assertEdicionDates(input: {
  inicio: string;
  fin: string;
  inscripcionDesde: string;
  inscripcionHasta: string;
  cupoMaximo: number | null;
}): void {
  const problems: string[] = [];
  if (input.fin < input.inicio) problems.push('La fecha de fin no puede ser anterior a la de inicio');
  if (input.inscripcionHasta < input.inscripcionDesde) problems.push('El cierre de inscripción no puede ser anterior a su apertura');
  if (input.inscripcionDesde > input.fin) problems.push('La inscripción debe abrir antes de que termine la edición');
  if (input.cupoMaximo !== null && input.cupoMaximo < 0) problems.push('El cupo no puede ser negativo');
  if (problems.length > 0) throw new BadRequestException(problems);
}
