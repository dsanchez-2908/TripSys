import { StateChip, type Tone } from '../../components/StateChip';
import type { CuotaCondicion, InscripcionEstado, ComponenteEstado } from '../../api/inscripciones';
import type { ClaseAsistenciaEstado } from '../../api/asistencia';
import type { FacturaEstadoFiltro } from '../../api/pagos';
import type { SolicitudBecaEstado } from '../../api/inscripciones';
import type { EdicionEstado } from '../../api/ediciones';
import type { PagoEstado } from '../../api/pagos';
import type { AlumnoEstado } from '../../api/alumnos';
import type { ConsultaEstado } from '../../api/consultas';

type ChipDef = { tone: Tone; label: string };

const INSCRIPCION: Record<InscripcionEstado, ChipDef> = {
  PENDIENTE_PAGO: { tone: 'warning', label: 'Pendiente de pago' },
  CONFIRMADA: { tone: 'success', label: 'Confirmada' },
  LISTA_ESPERA: { tone: 'info', label: 'Lista de espera' },
  FINALIZADA: { tone: 'neutral', label: 'Finalizada' },
  INCOMPLETA: { tone: 'error', label: 'Incompleta' },
  CANCELADA: { tone: 'neutral', label: 'Cancelada' },
};

const COMPONENTE: Record<ComponenteEstado, ChipDef> = {
  CONFIRMADA: { tone: 'success', label: 'Confirmado' },
  LISTA_ESPERA: { tone: 'info', label: 'Lista de espera' },
  APROBADA: { tone: 'success', label: 'Aprobado' },
  INCOMPLETA: { tone: 'error', label: 'Incompleto' },
  CANCELADA: { tone: 'neutral', label: 'Cancelado' },
};

const EDICION: Record<EdicionEstado, ChipDef> = {
  BORRADOR: { tone: 'neutral', label: 'Borrador' },
  ABIERTA: { tone: 'success', label: 'Abierta' },
  EN_CURSO: { tone: 'info', label: 'En curso' },
  FINALIZADA: { tone: 'neutral', label: 'Finalizada' },
  CANCELADA: { tone: 'error', label: 'Cancelada' },
};

const PAGO: Record<PagoEstado, ChipDef> = {
  PENDIENTE: { tone: 'warning', label: 'Pendiente' },
  APROBADO: { tone: 'success', label: 'Aprobado' },
  RECHAZADO: { tone: 'error', label: 'Rechazado' },
};

const CONDICION: Record<CuotaCondicion, ChipDef> = {
  PAGADA: { tone: 'success', label: 'Pagada' },
  AL_DIA: { tone: 'neutral', label: 'Al día' },
  EN_GRACIA: { tone: 'warning', label: 'En gracia' },
  VENCIDA: { tone: 'error', label: 'Vencida' },
  ANULADA: { tone: 'neutral', label: 'Anulada' },
};

const SOLICITUD_BECA: Record<SolicitudBecaEstado, ChipDef> = {
  PENDIENTE: { tone: 'warning', label: 'Beca en evaluación' },
  APROBADA: { tone: 'success', label: 'Beca aprobada' },
  RECHAZADA: { tone: 'error', label: 'Beca rechazada' },
  CANCELADA: { tone: 'neutral', label: 'Beca cancelada' },
};

const CONSULTA: Record<ConsultaEstado, ChipDef> = {
  PENDIENTE: { tone: 'warning', label: 'Pendiente' },
  RESPONDIDA: { tone: 'success', label: 'Respondida' },
  DESCARTADA: { tone: 'neutral', label: 'Descartada' },
};

const FACTURA: Record<FacturaEstadoFiltro, ChipDef> = {
  SIN_SOLICITUD: { tone: 'neutral', label: 'Sin solicitud' },
  PENDIENTE: { tone: 'warning', label: 'Pendiente' },
  GESTIONADA: { tone: 'success', label: 'Gestionada' },
};

const CLASE_ASISTENCIA: Record<ClaseAsistenciaEstado, ChipDef> = {
  CARGADA: { tone: 'success', label: 'Cargada' },
  PENDIENTE: { tone: 'warning', label: 'Pendiente' },
  HOY: { tone: 'info', label: 'Hoy' },
  FUTURA: { tone: 'neutral', label: 'Futura' },
  NO_REQUERIDA: { tone: 'neutral', label: 'No requerida' },
};

const labelsOf = <K extends string>(defs: Record<K, ChipDef>) =>
  Object.fromEntries(Object.entries<ChipDef>(defs).map(([key, def]) => [key, def.label])) as Record<
    K,
    string
  >;

export const INSCRIPCION_LABELS = labelsOf(INSCRIPCION);
export const EDICION_LABELS = labelsOf(EDICION);
export const PAGO_LABELS = labelsOf(PAGO);
export const SOLICITUD_BECA_LABELS = labelsOf(SOLICITUD_BECA);
export const FACTURA_LABELS = labelsOf(FACTURA);
export const CONSULTA_LABELS = labelsOf(CONSULTA);

export function ConsultaEstadoChip({ estado }: { estado: ConsultaEstado }) {
  return <StateChip {...CONSULTA[estado]} pulse={estado === 'PENDIENTE'} />;
}

export function SolicitudBecaEstadoChip({ estado }: { estado: SolicitudBecaEstado }) {
  return <StateChip {...SOLICITUD_BECA[estado]} pulse={estado === 'PENDIENTE'} />;
}

/** `null` es un pago sin solicitud de factura. */
export function FacturaEstadoChip({ estado }: { estado: FacturaEstadoFiltro | null }) {
  return <StateChip {...FACTURA[estado ?? 'SIN_SOLICITUD']} />;
}

export function ClaseAsistenciaChip({ estado }: { estado: ClaseAsistenciaEstado }) {
  return <StateChip {...CLASE_ASISTENCIA[estado]} />;
}

export function InscripcionEstadoChip({ estado }: { estado: InscripcionEstado }) {
  return <StateChip {...INSCRIPCION[estado]} />;
}

export function ComponenteEstadoChip({ estado }: { estado: ComponenteEstado }) {
  return <StateChip {...COMPONENTE[estado]} />;
}

export function EdicionEstadoChip({ estado }: { estado: EdicionEstado }) {
  return <StateChip {...EDICION[estado]} />;
}

export function PagoEstadoChip({ estado }: { estado: PagoEstado }) {
  return <StateChip {...PAGO[estado]} pulse={estado === 'PENDIENTE'} />;
}

export function CuotaCondicionChip({ condicion }: { condicion: CuotaCondicion }) {
  return <StateChip {...CONDICION[condicion]} />;
}

export function ActivoChip({ activo }: { activo: boolean }) {
  return <StateChip tone={activo ? 'success' : 'neutral'} label={activo ? 'Activo' : 'Inactivo'} />;
}

export function AlumnoEstadoChip({ estado }: { estado: AlumnoEstado }) {
  return <ActivoChip activo={estado === 'ACTIVO'} />;
}
