import type { BecaAplicaA } from '../propuestas/arancel.domain.js';

export type SolicitudBecaEstado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA';

export type SolicitudBeca = {
  id: number;
  inscripcionId: number;
  inscripcionEstado: string;
  alumnoId: number;
  alumno: string;
  alumnoDni: string;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  /** Lo que escribió el alumno para justificar el pedido. */
  descripcion: string;
  /** Requisitos vigentes cuando el alumno pidió la beca. */
  requisitos: string | null;
  estado: SolicitudBecaEstado;
  becaId: number | null;
  beca: string | null;
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA | null;
  /** Rechazo: motivo (obligatorio). Aprobación: observación opcional. */
  motivo: string | null;
  evaluadaPor: string | null;
  evaluadaAt: string | null;
  createdAt: string;
};

export type SolicitudBecaFilter = {
  estado?: SolicitudBecaEstado;
  alumnoId?: number;
  edicionId?: number;
  propuestaId?: number;
  search?: string;
};

export type NewSolicitudBeca = { inscripcionId: number; alumnoId: number; descripcion: string; requisitos: string | null };

export type BecaApproval = {
  becaId: number | null;
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA;
  observacion: string | null;
  userId: number;
  at: Date;
};

/** Puerto de persistencia de solicitudes de beca; el adaptador Knex está en `knex-becas.repository.ts`. */
export abstract class BecasRepository {
  abstract insert(solicitud: NewSolicitudBeca): Promise<number>;
  abstract findById(id: number): Promise<SolicitudBeca | null>;
  abstract list(filter: SolicitudBecaFilter): Promise<SolicitudBeca[]>;
  /** Resuelve solo si sigue PENDIENTE: devuelve false si otra persona ya la resolvió. */
  abstract approve(id: number, approval: BecaApproval): Promise<boolean>;
  abstract reject(id: number, motivo: string, userId: number, at: Date): Promise<boolean>;
  /** Hay pagos informados o aprobados para la inscripción (una beca ya no se puede pedir). */
  abstract hasPayments(inscripcionId: number): Promise<boolean>;
  abstract countPending(): Promise<number>;
}
