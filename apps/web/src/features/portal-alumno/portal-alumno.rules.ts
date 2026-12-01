import type {
  AccionDisponible,
  ArancelResumen,
  BecaAplicaA,
  ComponenteEstado,
  ConsultaAlumno,
  ConsultaEstado,
  ConsultasModo,
  CuotaCondicion,
  InscripcionEstado,
  MedioPago,
  MiInscripcion,
  PagoEstado,
  PropuestaDisponible,
  SolicitudBecaResumen,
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

/** Una cuota anulada con importe original quedó cubierta por una beca; el resto de las anuladas no se muestran. */
export function cuotaBadge(cuota: { condicion: CuotaCondicion; importeOriginal: number | null }): Badge {
  return cuota.condicion === 'ANULADA' && cuota.importeOriginal !== null
    ? { label: 'Cubierta por la beca', tone: 'success' }
    : CONDICION_BADGES[cuota.condicion];
}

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
  LISTA_ESPERA: 'Sin cupo disponible: podés anotarte en la lista de espera.',
  SIN_CUPO: 'Sin cupo disponible y la propuesta no admite lista de espera.',
  YA_INSCRIPTO: '',
};

/** Los medios "solo manual" (efectivo, tarjeta) los registra Administración: el alumno no los informa. */
export function informableMedios(medios: MedioPago[]): MedioPago[] {
  return medios.filter((medio) => medio.activo && !medio.soloManual);
}

export function hasManualMedios(medios: MedioPago[]): boolean {
  return medios.some((medio) => medio.activo && medio.soloManual);
}

/** Con una transferencia se muestran los datos de la cuenta de la escuela. */
export function esTransferencia(medio: Pick<MedioPago, 'nombre'> | undefined): boolean {
  return medio !== undefined && /^transferencia/i.test(medio.nombre.trim());
}

/* ---------- Becas ---------- */

const APLICA_A_LABELS: Record<BecaAplicaA, string> = {
  TODO: 'sobre todo',
  MATRICULA: 'sobre la matrícula',
  CUOTAS: 'sobre las cuotas',
};

/** Descuento de una beca aprobada: "50%" o el monto fijo. */
export function becaDescuento(solicitud: SolicitudBecaResumen): string {
  if (solicitud.porcentaje !== null) return `${solicitud.porcentaje}%`;
  return solicitud.monto !== null ? formatMoney(solicitud.monto) : '';
}

/** Chip del estado de la solicitud de beca (null si fue cancelada: no hay nada que mostrar). */
export function becaBadge(solicitud: SolicitudBecaResumen | null): Badge | null {
  if (!solicitud) return null;
  switch (solicitud.estado) {
    case 'PENDIENTE':
      return { label: 'Beca en evaluación', tone: 'warning' };
    case 'APROBADA': {
      const aplica = solicitud.aplicaA ? ` ${APLICA_A_LABELS[solicitud.aplicaA]}` : '';
      return { label: `Beca aprobada: ${becaDescuento(solicitud)}${aplica}`, tone: 'success' };
    }
    case 'RECHAZADA':
      return { label: 'Beca rechazada', tone: 'error' };
    case 'CANCELADA':
      return null;
  }
}

export function becaPendiente(inscripcion: Pick<MiInscripcion, 'solicitudBeca'>): boolean {
  return inscripcion.solicitudBeca?.estado === 'PENDIENTE';
}

/** Se puede pedir beca una sola vez, mientras la vacante está reservada y no hay pagos. */
export function puedeSolicitarBeca(inscripcion: MiInscripcion): boolean {
  return (
    ['PENDIENTE_PAGO', 'LISTA_ESPERA'].includes(inscripcion.estado) &&
    inscripcion.solicitudBeca === null &&
    !inscripcion.cuotas.some((cuota) => cuota.estado === 'PAGADA')
  );
}

/** Beca del 100%: inscripción confirmada, con beca aprobada y sin cuotas por pagar. */
export function sinNadaQuePagar(inscripcion: MiInscripcion): boolean {
  return (
    inscripcion.estado === 'CONFIRMADA' &&
    inscripcion.solicitudBeca?.estado === 'APROBADA' &&
    !inscripcion.cuotas.some((cuota) => cuota.estado === 'PENDIENTE')
  );
}

export type BecaTarget = { edicionId: number } | { inscripcionId: number };

/**
 * A qué se asocia el pedido de beca desde el detalle de una propuesta (null si no se puede pedir):
 * sin inscripción se pide por la edición; con inscripción vigente, por la inscripción.
 */
export function becaTargetOf(
  propuesta: PropuestaDisponible,
  inscripcion: MiInscripcion | undefined,
): BecaTarget | null {
  if (!propuesta.requisitosBeca) return null;
  if (propuesta.accion === 'INSCRIBIRME' || propuesta.accion === 'LISTA_ESPERA') {
    return { edicionId: propuesta.edicionId };
  }
  if (propuesta.accion === 'YA_INSCRIPTO' && inscripcion && puedeSolicitarBeca(inscripcion)) {
    return { inscripcionId: inscripcion.id };
  }
  return null;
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

export const CONSULTAS_AVISO: Record<ConsultasModo, string | null> = {
  DESHABILITADAS: null,
  PUBLICAS:
    'Las consultas de esta propuesta son públicas: todos los alumnos pueden ver tu pregunta y su respuesta.',
  PRIVADAS: 'Las consultas de esta propuesta son privadas: solo vos ves tu pregunta y la respuesta.',
};

export const CONSULTAS_VACIO: Record<ConsultasModo, string> = {
  DESHABILITADAS: 'Todavía no hiciste ninguna consulta.',
  PUBLICAS: 'Todavía no hay consultas. ¡Sé la primera persona en preguntar!',
  PRIVADAS: 'Todavía no hiciste ninguna consulta.',
};

const CONSULTA_BADGES: Record<ConsultaEstado, Badge> = {
  PENDIENTE: { label: 'Pendiente de respuesta', tone: 'warning' },
  RESPONDIDA: { label: 'Respondida', tone: 'success' },
  DESCARTADA: { label: 'No publicada', tone: 'neutral' },
};

/** Solo las consultas propias muestran estado: las de otros alumnos llegan siempre respondidas. */
export function consultaBadge(consulta: Pick<ConsultaAlumno, 'estado' | 'esMia'>): Badge | null {
  return consulta.esMia ? CONSULTA_BADGES[consulta.estado] : null;
}

/** Se pregunta solo si la propuesta lo habilita; con consultas deshabilitadas queda el historial propio. */
export function puedeConsultar(modo: ConsultasModo): boolean {
  return modo !== 'DESHABILITADAS';
}

/** Con el modo deshabilitado la sección solo aparece si el alumno tiene consultas propias. */
export function mostrarConsultas(modo: ConsultasModo, cantidad: number): boolean {
  return puedeConsultar(modo) || cantidad > 0;
}
