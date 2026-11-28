import { apiFetch } from './http';
import { buildQuery } from './query';
import type { ModoInscripcion } from './propuestas';

export const INSCRIPCION_ESTADOS = [
  'PENDIENTE_PAGO',
  'CONFIRMADA',
  'LISTA_ESPERA',
  'FINALIZADA',
  'INCOMPLETA',
  'CANCELADA',
] as const;
export type InscripcionEstado = (typeof INSCRIPCION_ESTADOS)[number];

export type SolicitudBecaEstado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA';
export type BecaAplicaA = 'TODO' | 'MATRICULA' | 'CUOTAS';

/** Resumen de la solicitud de beca que viaja dentro de cada inscripción. */
export type SolicitudBecaResumen = {
  id: number;
  estado: SolicitudBecaEstado;
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA | null;
  /** Motivo del rechazo, u observación si fue aprobada. */
  motivo: string | null;
};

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
  solicitudBeca: SolicitudBecaResumen | null;
};

export type InscripcionFilter = {
  estado?: InscripcionEstado;
  edicionId?: number;
  propuestaId?: number;
  alumnoId?: number;
};

export type CuotaEstado = 'PENDIENTE' | 'PAGADA' | 'ANULADA';
export type CuotaCondicion = 'PAGADA' | 'AL_DIA' | 'EN_GRACIA' | 'VENCIDA' | 'ANULADA';

export type Cuota = {
  id: number;
  inscripcionId: number;
  numero: number;
  concepto: string;
  importe: number;
  /** Importe antes de la beca; null si no tuvo descuento. */
  importeOriginal: number | null;
  vencimiento: string;
  estado: CuotaEstado;
  condicion: CuotaCondicion;
};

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

export type CreateInscripcionInput = {
  alumnoId: number;
  edicionId: number;
  becaId: number | null;
};

export function listInscripciones(filter: InscripcionFilter = {}): Promise<Inscripcion[]> {
  return apiFetch<Inscripcion[]>(`/inscripciones${buildQuery(filter)}`);
}

export function getInscripcion(id: number): Promise<Inscripcion> {
  return apiFetch<Inscripcion>(`/inscripciones/${id}`);
}

export function createInscripcion(input: CreateInscripcionInput): Promise<Inscripcion> {
  return apiFetch<Inscripcion>('/inscripciones', { method: 'POST', body: input });
}

export function cancelInscripcion(id: number, motivo: string): Promise<Inscripcion> {
  return apiFetch<Inscripcion>(`/inscripciones/${id}/cancelar`, { method: 'POST', body: { motivo } });
}

export function closeInscripcion(
  id: number,
  estado: 'FINALIZADA' | 'INCOMPLETA',
  motivo: string | null,
): Promise<Inscripcion> {
  return apiFetch<Inscripcion>(`/inscripciones/${id}/cerrar`, {
    method: 'POST',
    body: { estado, motivo },
  });
}

export function listCuotas(inscripcionId: number): Promise<Cuota[]> {
  return apiFetch<Cuota[]>(`/inscripciones/${inscripcionId}/cuotas`);
}

export function listInscripcionComponentes(inscripcionId: number): Promise<InscripcionComponente[]> {
  return apiFetch<InscripcionComponente[]>(`/inscripciones/${inscripcionId}/componentes`);
}

export function selectComponente(
  inscripcionId: number,
  ofertaId: number,
): Promise<InscripcionComponente[]> {
  return apiFetch<InscripcionComponente[]>(`/inscripciones/${inscripcionId}/componentes`, {
    method: 'POST',
    body: { ofertaId },
  });
}

export function unselectComponente(
  inscripcionId: number,
  seleccionId: number,
): Promise<InscripcionComponente[]> {
  return apiFetch<InscripcionComponente[]>(
    `/inscripciones/${inscripcionId}/componentes/${seleccionId}`,
    { method: 'DELETE' },
  );
}

export function setComponenteResultado(
  inscripcionId: number,
  seleccionId: number,
  estado: 'APROBADA' | 'INCOMPLETA',
): Promise<InscripcionComponente[]> {
  return apiFetch<InscripcionComponente[]>(
    `/inscripciones/${inscripcionId}/componentes/${seleccionId}`,
    { method: 'PATCH', body: { estado } },
  );
}
