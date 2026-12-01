import { apiFetch } from './http';
import { buildQuery } from './query';

export const CONSULTA_ESTADOS = ['PENDIENTE', 'RESPONDIDA', 'DESCARTADA'] as const;
export type ConsultaEstado = (typeof CONSULTA_ESTADOS)[number];

/** Consulta de un alumno sobre una edición (bandeja de Administración y Supervisión). */
export type Consulta = {
  id: number;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  alumnoId: number;
  alumnoNombre: string;
  alumnoApellido: string;
  /** «Apellido, Nombre». */
  alumno: string;
  alumnoDni: string;
  pregunta: string;
  estado: ConsultaEstado;
  respuesta: string | null;
  respondidaPor: string | null;
  respondidaAt: string | null;
  createdAt: string;
};

export type ConsultaFilter = {
  estado?: ConsultaEstado;
  alumnoId?: number;
  edicionId?: number;
  propuestaId?: number;
  search?: string;
};

export function listConsultas(filter: ConsultaFilter = {}): Promise<Consulta[]> {
  return apiFetch<Consulta[]>(`/consultas${buildQuery(filter)}`);
}

export function getConsulta(id: number): Promise<Consulta> {
  return apiFetch<Consulta>(`/consultas/${id}`);
}

export function getConsultasPendientesTotal(): Promise<{ total: number }> {
  return apiFetch<{ total: number }>('/consultas/pendientes/total');
}

/** Responde la consulta; si ya estaba respondida, corrige la respuesta. */
export function responderConsulta(id: number, respuesta: string): Promise<Consulta> {
  return apiFetch<Consulta>(`/consultas/${id}/responder`, { method: 'POST', body: { respuesta } });
}

/** Modera una consulta inapropiada: deja de verse para los demás alumnos. */
export function descartarConsulta(id: number): Promise<Consulta> {
  return apiFetch<Consulta>(`/consultas/${id}/descartar`, { method: 'POST' });
}
