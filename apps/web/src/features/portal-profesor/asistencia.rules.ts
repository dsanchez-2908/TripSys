import type { Tone } from '../../components/StateChip';
import type { EstadoAsistencia } from '../../api/portal-profesor';

/** El tono sale del catálogo: lo que cuenta falta es rojo; justificada y tarde se distinguen por nombre. */
export function estadoTone(estado: EstadoAsistencia): Tone {
  if (estado.cuentaFalta) return 'error';
  if (/justific/i.test(estado.nombre)) return 'warning';
  if (/tarde/i.test(estado.nombre)) return 'info';
  return 'success';
}

export function isAusente(estado: EstadoAsistencia): boolean {
  return estado.cuentaFalta || /ausen/i.test(estado.nombre);
}

/** Estado "Presente" del catálogo (el que usa «Marcar todos presentes»). */
export function presenteEstado(estados: EstadoAsistencia[]): EstadoAsistencia | undefined {
  return (
    estados.find((estado) => !estado.cuentaFalta && /presente/i.test(estado.nombre)) ??
    estados.find((estado) => !isAusente(estado) && !/tarde/i.test(estado.nombre))
  );
}

/** Por qué no se puede tomar asistencia (null si se puede). */
export function bloqueoAsistencia(
  clase: { requiereAsistencia: boolean; fecha: string },
  puedeTomarAsistencia: boolean,
  asistenciaCargada: boolean,
): string | null {
  if (puedeTomarAsistencia) return null;
  if (!clase.requiereAsistencia) return 'Esta propuesta no requiere tomar asistencia.';
  if (asistenciaCargada) return ASISTENCIA_CARGADA;
  return 'Todavía no se puede tomar asistencia: es una clase futura. Vas a poder hacerlo desde el día de la clase.';
}

export const ASISTENCIA_CARGADA =
  'La asistencia ya fue cargada y no puede modificarse. Si hay un error, pedile a Administración o Supervisión que la corrija.';

/** Con asistencia cargada la clase ya no se toma: solo se consulta. */
export function asistenciaCargada(clase: { registrados: number }): boolean {
  return clase.registrados > 0;
}
