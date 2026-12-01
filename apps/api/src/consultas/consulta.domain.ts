export const CONSULTA_MODOS = ['DESHABILITADAS', 'PUBLICAS', 'PRIVADAS'] as const;
export type ConsultaModo = (typeof CONSULTA_MODOS)[number];

export const CONSULTA_ESTADOS = ['PENDIENTE', 'RESPONDIDA', 'DESCARTADA'] as const;
export type ConsultaEstado = (typeof CONSULTA_ESTADOS)[number];

/** La edición prevalece sobre la propuesta; si no define nada (null), rige la de la propuesta. */
export function effectiveConsultaModo(edicion: ConsultaModo | null, propuesta: ConsultaModo): ConsultaModo {
  return edicion ?? propuesta;
}

/**
 * Qué consultas ve un alumno: las suyas siempre (salvo descartadas ajenas, que nadie más ve) y, si las
 * consultas son públicas, también las ya respondidas de los demás. Descartadas = moderadas por Administración.
 */
export function isVisibleToStudent(
  consulta: { estado: ConsultaEstado; alumnoId: number },
  studentId: number,
  modo: ConsultaModo,
): boolean {
  if (consulta.alumnoId === studentId) return true;
  return modo === 'PUBLICAS' && consulta.estado === 'RESPONDIDA';
}

/** Nombre para mostrar a otros alumnos: solo el nombre y la inicial del apellido. */
export function publicAuthorName(nombre: string, apellido: string): string {
  const initial = apellido.trim().charAt(0).toUpperCase();
  return initial ? `${nombre.trim()} ${initial}.` : nombre.trim();
}
