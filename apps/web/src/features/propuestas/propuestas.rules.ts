import type { Role } from '../../api/me';
import { type ArancelTipo, CONSULTAS_MODOS, type ConsultasModo, type ModoInscripcion } from '../../api/propuestas';

/** Alta/edición de propuestas, componentes y aranceles: solo Administración (Supervisión consulta). */
export const canManagePropuestas = (role: Role): boolean => role === 'ADMINISTRADOR';

export const MODO_LABELS: Record<ModoInscripcion, string> = {
  CERRADA: 'Cerrada (propuesta completa)',
  FLEXIBLE: 'Flexible (por componentes)',
};

export const CONSULTAS_LABELS: Record<ConsultasModo, string> = {
  DESHABILITADAS: 'Deshabilitadas',
  PUBLICAS: 'Públicas',
  PRIVADAS: 'Privadas',
};

export const CONSULTAS_HELP: Record<ConsultasModo, string> = {
  DESHABILITADAS: 'Los alumnos no pueden hacer consultas.',
  PUBLICAS: 'Cualquier alumno ve las preguntas respondidas de los demás.',
  PRIVADAS: 'Solo ve su pregunta y la respuesta quien preguntó.',
};

/** Texto de ayuda del selector de consultas (propuesta y edición). */
export const CONSULTAS_AYUDA = `Públicas: ${CONSULTAS_HELP.PUBLICAS.toLowerCase()} Privadas: ${CONSULTAS_HELP.PRIVADAS.toLowerCase()} Deshabilitadas: ${CONSULTAS_HELP.DESHABILITADAS.toLowerCase()}`;

export const CONSULTAS_OPTIONS = CONSULTAS_MODOS.map((value) => ({
  value,
  label: CONSULTAS_LABELS[value],
}));

/** Modo propio de la edición; `null` rige el de la propuesta. */
export const edicionConsultasLabel = (modo: ConsultasModo | null): string =>
  modo === null ? 'Igual que la propuesta' : CONSULTAS_LABELS[modo];

export const ARANCEL_TIPO_LABELS: Record<ArancelTipo, string> = {
  GRATUITA: 'Gratuita',
  MATRICULA: 'Solo matrícula',
  UNICO: 'Pago único',
  CUOTAS: 'En cuotas',
  OTRA: 'Otra combinación',
};

export const ARANCEL_TIPO_HELP: Record<ArancelTipo, string> = {
  GRATUITA: 'Sin costo: no lleva importes ni cuotas y la inscripción se confirma directamente.',
  MATRICULA: 'Se cobra una matrícula al inscribirse. Indicá su importe.',
  UNICO: 'Se cobra un único arancel al inscribirse. Indicá su importe.',
  CUOTAS:
    'Cuotas mensuales; la primera vence en el mes de inicio de la edición. Podés sumar una matrícula al inscribirse.',
  OTRA: 'Combiná matrícula, arancel único y cuotas. Indicá al menos un importe.',
};

/** Los componentes solo se eligen en propuestas flexibles; en una cerrada son informativos. */
export const componentesAreSelectable = (modo: ModoInscripcion): boolean => modo === 'FLEXIBLE';

/** Total que paga un alumno sin beca con el arancel indicado. */
export function arancelTotal(values: {
  importeMatricula: number;
  importeUnico: number;
  cantidadCuotas: number;
  importeCuota: number;
}): number {
  return values.importeMatricula + values.importeUnico + values.importeCuota * values.cantidadCuotas;
}
