import type { CuotaEstado, InscripcionEstado } from './inscripcion.domain.js';
import type { BecaAplicaA, BecaDecision } from '../propuestas/arancel.domain.js';
import type { ModoInscripcion } from '../propuestas/propuestas.repository.js';

export type Inscripcion = {
  id: number;
  alumnoId: number;
  alumno: string;
  alumnoDni: string;
  edicionId: number;
  edicion: string;
  edicionInicio: string;
  edicionFin: string;
  propuestaId: number;
  propuesta: string;
  tipo: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  estado: InscripcionEstado;
  ordenEspera: number | null;
  inscripcionAt: string;
  reservaVence: string | null;
  cursadaHabilitada: boolean;
  confirmacionAt: string | null;
  cierreAt: string | null;
  motivoCierre: string | null;
  becaId: number | null;
  beca: string | null;
  /** Pedido de beca del alumno (evaluado por Administración/Supervisión), si lo hubo. */
  solicitudBeca: SolicitudBecaResumen | null;
};

export type SolicitudBecaResumen = {
  id: number;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA';
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA | null;
  motivo: string | null;
};

export type InscripcionFilter = {
  alumnoId?: number;
  edicionId?: number;
  propuestaId?: number;
  estados?: readonly InscripcionEstado[];
  search?: string;
};

export type Cuota = {
  id: number;
  inscripcionId: number;
  numero: number;
  concepto: string;
  importe: number;
  vencimiento: string;
  estado: CuotaEstado;
  /** Importe antes del descuento de una beca evaluada (null si no hubo descuento). */
  importeOriginal: number | null;
};

export type NewCuota = Omit<Cuota, 'id' | 'inscripcionId' | 'estado' | 'importeOriginal'> & { importeOriginal?: number | null };

export type ComponenteEstado = 'CONFIRMADA' | 'LISTA_ESPERA' | 'APROBADA' | 'INCOMPLETA' | 'CANCELADA';

export type InscripcionComponente = {
  id: number;
  inscripcionId: number;
  ofertaId: number;
  componenteId: number;
  componente: string;
  estado: ComponenteEstado;
  ordenEspera: number | null;
};

export type SeatAssignment = { id: number; estado: InscripcionEstado; ordenEspera: number | null };
export type Promoted = { id: number; alumnoId: number; becaId: number | null };

/** Error de negocio devuelto por los procedimientos de cupo (`SIGNAL`): el service lo traduce a HTTP. */
export class SeatError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/** Puerto de persistencia de inscripciones, cuotas y elecciones de componentes. */
export abstract class InscripcionesRepository {
  abstract assignSeat(args: {
    edicionId: number;
    alumnoId: number;
    becaId: number | null;
    allowWaitlist: boolean;
    confirmDirectly: boolean;
    reservaVence: Date | null;
  }): Promise<SeatAssignment>;
  abstract promoteNext(edicionId: number, reservaVence: Date | null): Promise<Promoted | null>;

  abstract findById(id: number): Promise<Inscripcion | null>;
  abstract list(filter: InscripcionFilter): Promise<Inscripcion[]>;
  abstract markCancelled(id: number, motivo: string, at: Date): Promise<void>;
  abstract markClosed(id: number, estado: 'FINALIZADA' | 'INCOMPLETA', motivo: string | null, at: Date): Promise<void>;
  abstract markConfirmed(id: number, at: Date): Promise<void>;
  abstract setCursadaHabilitada(id: number, habilitada: boolean): Promise<void>;

  abstract insertCuotas(inscripcionId: number, cuotas: NewCuota[]): Promise<void>;
  abstract listCuotas(inscripcionId: number): Promise<Cuota[]>;
  abstract findCuota(id: number): Promise<Cuota | null>;
  abstract markCuotaPagada(id: number): Promise<void>;
  abstract annulPendingCuotas(inscripcionId: number): Promise<void>;
  /** Aplica el descuento de una beca a una cuota pendiente (guarda el importe original; en 0 la anula). */
  abstract discountCuota(id: number, importe: number): Promise<void>;
  /** Descuento aprobado de la solicitud de beca, aún no volcado a cuotas (para armar el plan al salir de la lista de espera). */
  abstract approvedScholarship(inscripcionId: number): Promise<BecaDecision | null>;
  abstract restartReservation(id: number, reservaVence: Date | null): Promise<void>;
  /** Una inscripción cancelada deja sin efecto su pedido de beca pendiente. */
  abstract cancelPendingScholarship(inscripcionId: number): Promise<void>;

  /** Reservas vencidas sin ningún pago esperando validación ni beca en evaluación. */
  abstract expiredReservations(now: Date): Promise<number[]>;
  /** Inscripciones confirmadas con al menos una cuota pendiente (candidatas al barrido de tolerancia). */
  abstract confirmedWithPendingCuotas(): Promise<number[]>;
  abstract editionsWithWaitlist(): Promise<number[]>;

  abstract assignComponent(inscripcionId: number, ofertaId: number, allowWaitlist: boolean): Promise<{ id: number; estado: ComponenteEstado; ordenEspera: number | null }>;
  abstract promoteNextComponent(ofertaId: number): Promise<{ id: number; inscripcionId: number } | null>;
  abstract listComponentes(inscripcionId: number): Promise<InscripcionComponente[]>;
  abstract findComponente(id: number): Promise<InscripcionComponente | null>;
  abstract setComponenteEstado(id: number, estado: ComponenteEstado): Promise<void>;
  abstract ofertasWithWaitlist(): Promise<number[]>;
}
