import { apiFetch } from './http';
import { buildQuery } from './query';
import type { BecaAplicaA, InscripcionEstado, SolicitudBecaEstado } from './inscripciones';

export const SOLICITUD_BECA_ESTADOS = ['PENDIENTE', 'APROBADA', 'RECHAZADA', 'CANCELADA'] as const;

export type SolicitudBeca = {
  id: number;
  inscripcionId: number;
  inscripcionEstado: InscripcionEstado;
  alumnoId: number;
  alumno: string;
  alumnoDni: string;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  descripcion: string;
  /** Requisitos vigentes cuando el alumno pidió la beca. */
  requisitos: string | null;
  estado: SolicitudBecaEstado;
  becaId: number | null;
  beca: string | null;
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA | null;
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

/** Exactamente un criterio: plantilla (`becaId`), `porcentaje` o `monto`. */
export type AprobarBecaInput = {
  becaId?: number;
  porcentaje?: number;
  monto?: number;
  aplicaA: BecaAplicaA;
  observacion?: string;
};

export function listSolicitudesBeca(filter: SolicitudBecaFilter = {}): Promise<SolicitudBeca[]> {
  return apiFetch<SolicitudBeca[]>(`/becas/solicitudes${buildQuery(filter)}`);
}

export function getSolicitudBeca(id: number): Promise<SolicitudBeca> {
  return apiFetch<SolicitudBeca>(`/becas/solicitudes/${id}`);
}

export function approveSolicitudBeca(id: number, input: AprobarBecaInput): Promise<SolicitudBeca> {
  return apiFetch<SolicitudBeca>(`/becas/solicitudes/${id}/aprobar`, {
    method: 'POST',
    body: input,
  });
}

export function rejectSolicitudBeca(id: number, motivo: string): Promise<SolicitudBeca> {
  return apiFetch<SolicitudBeca>(`/becas/solicitudes/${id}/rechazar`, {
    method: 'POST',
    body: { motivo },
  });
}
