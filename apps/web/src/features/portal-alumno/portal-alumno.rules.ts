import type {
  AccionDisponible,
  ArancelResumen,
  ComponenteEstado,
  CuotaCondicion,
  InscripcionEstado,
  MedioPago,
  PagoEstado,
} from '../../api/portal-alumno';
import type { Tone } from '../../components/StateChip';
import { formatMoney } from '../../lib/format';

type Badge = { label: string; tone: Tone };

export const INSCRIPCION_BADGES: Record<InscripcionEstado, Badge> = {
  PENDIENTE_PAGO: { label: 'Pendiente de pago', tone: 'warning' },
  CONFIRMADA: { label: 'Confirmada', tone: 'success' },
  LISTA_ESPERA: { label: 'Lista de espera', tone: 'info' },
  FINALIZADA: { label: 'Finalizada', tone: 'neutral' },
  INCOMPLETA: { label: 'Incompleta', tone: 'warning' },
  CANCELADA: { label: 'Cancelada', tone: 'error' },
};

export const COMPONENTE_BADGES: Record<ComponenteEstado, Badge> = {
  CONFIRMADA: { label: 'Confirmado', tone: 'success' },
  LISTA_ESPERA: { label: 'Lista de espera', tone: 'info' },
  APROBADA: { label: 'Aprobado', tone: 'success' },
  INCOMPLETA: { label: 'Incompleto', tone: 'warning' },
  CANCELADA: { label: 'Cancelado', tone: 'neutral' },
};

export const CONDICION_BADGES: Record<CuotaCondicion, Badge> = {
  PAGADA: { label: 'Pagada', tone: 'success' },
  AL_DIA: { label: 'Al día', tone: 'success' },
  EN_GRACIA: { label: 'En gracia', tone: 'warning' },
  VENCIDA: { label: 'Vencida', tone: 'error' },
  ANULADA: { label: 'Anulada', tone: 'neutral' },
};

export const PAGO_BADGES: Record<PagoEstado, Badge> = {
  PENDIENTE: { label: 'Pendiente de validación', tone: 'warning' },
  APROBADO: { label: 'Aprobado', tone: 'success' },
  RECHAZADO: { label: 'Rechazado', tone: 'error' },
};

/** Resumen del arancel para las tarjetas: "Gratuita", "Matrícula + 3 cuotas de $ ..." o "Pago único $ ...". */
export function arancelSummary(arancel: ArancelResumen | null): string {
  if (!arancel || arancel.tipo === 'GRATUITA') return 'Gratuita';
  const parts: string[] = [];
  if (arancel.importeMatricula > 0) parts.push(`Matrícula ${formatMoney(arancel.importeMatricula)}`);
  if (arancel.cantidadCuotas > 0 && arancel.importeCuota > 0) {
    parts.push(`${arancel.cantidadCuotas} cuotas de ${formatMoney(arancel.importeCuota)}`);
  }
  if (arancel.importeUnico > 0) parts.push(`Pago único ${formatMoney(arancel.importeUnico)}`);
  return parts.length > 0 ? parts.join(' + ') : 'Gratuita';
}

export function isGratuita(arancel: ArancelResumen | null): boolean {
  return arancelSummary(arancel) === 'Gratuita';
}

export const ACCION_HINT: Record<AccionDisponible, string> = {
  INSCRIBIRME: '',
  LISTA_ESPERA: 'No hay cupo: quedás en lista de espera.',
  SIN_CUPO: 'No hay cupo disponible y la propuesta no admite lista de espera.',
  YA_INSCRIPTO: '',
};

/** Los medios "solo manual" (efectivo, tarjeta) los registra Administración: el alumno no los informa. */
export function informableMedios(medios: MedioPago[]): MedioPago[] {
  return medios.filter((medio) => medio.activo && !medio.soloManual);
}

export function hasManualMedios(medios: MedioPago[]): boolean {
  return medios.some((medio) => medio.activo && medio.soloManual);
}

/** Texto de por qué la cursada está deshabilitada (null si no corresponde avisar). */
export function cursadaMotivo(
  estado: InscripcionEstado,
  habilitada: boolean,
  hayCuotaVencida: boolean,
): string | null {
  if (estado !== 'CONFIRMADA' || habilitada) return null;
  return hayCuotaVencida
    ? 'Tenés una cuota vencida: regularizá el pago para recuperar el acceso a la cursada.'
    : 'La cursada está deshabilitada. Consultá con Administración.';
}
