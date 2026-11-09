import type { Role } from '../../api/me';
import type { ArancelTipo, ModoInscripcion } from '../../api/propuestas';

/** Alta/edición de propuestas, componentes y aranceles: solo Administración (Supervisión consulta). */
export const canManagePropuestas = (role: Role): boolean => role === 'ADMINISTRADOR';

export const MODO_LABELS: Record<ModoInscripcion, string> = {
  CERRADA: 'Cerrada (propuesta completa)',
  FLEXIBLE: 'Flexible (por componentes)',
};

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
