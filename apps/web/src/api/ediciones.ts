import type { Arancel, ArancelInput, ConsultasModo, ModoInscripcion } from './propuestas';
import { apiFetch } from './http';

export const EDICION_ESTADOS = ['BORRADOR', 'ABIERTA', 'EN_CURSO', 'FINALIZADA', 'CANCELADA'] as const;
export type EdicionEstado = (typeof EDICION_ESTADOS)[number];

export type Edicion = {
  id: number;
  propuestaId: number;
  propuesta: string;
  propuestaCodigo: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  nombre: string;
  inicio: string;
  fin: string;
  modalidadId: number;
  modalidad: string;
  /** `null` = sin límite de lugares (nunca hay lista de espera). */
  cupoMaximo: number | null;
  listaEspera: boolean;
  inscripcionDesde: string;
  inscripcionHasta: string;
  requisitos: string | null;
  /** Requisitos de beca de la edición; si está vacío rige el de la propuesta. */
  requisitosBeca: string | null;
  /** Modo de consultas propio; `null` = igual que la propuesta. */
  consultas: ConsultasModo | null;
  estado: EdicionEstado;
  ocupados: number;
  /** `null` cuando no hay límite de cupo. */
  disponibles: number | null;
  enEspera: number;
};

export type EdicionInput = {
  propuestaId: number;
  nombre: string;
  inicio: string;
  fin: string;
  modalidadId: number;
  /** `null` = sin límite. */
  cupoMaximo: number | null;
  listaEspera: boolean;
  inscripcionDesde: string;
  inscripcionHasta: string;
  requisitos: string | null;
  requisitosBeca: string | null;
  consultas: ConsultasModo | null;
};

export type Oferta = {
  id: number;
  edicionId: number;
  componenteId: number;
  componente: string;
  obligatorio: boolean;
  inicio: string | null;
  fin: string | null;
  cupoMaximo: number;
  listaEspera: boolean;
  requisitos: string | null;
  activo: boolean;
  ocupados: number;
  disponibles: number;
  enEspera: number;
};

export type OfertaInput = {
  componenteId: number;
  inicio: string | null;
  fin: string | null;
  cupoMaximo: number;
  listaEspera: boolean;
  requisitos: string | null;
  activo: boolean;
};

export type Clase = {
  id: number;
  edicionId: number;
  ofertaId: number | null;
  componente: string | null;
  profesorId: number;
  profesor: string;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  lugar: string | null;
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
};

export type ClaseInput = {
  ofertaId: number | null;
  profesorId: number;
  numero?: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  lugar: string | null;
  esVirtual: boolean;
  /** Obligatorios (https://) si la clase es virtual; si no, null. */
  linkProfesor: string | null;
  linkAlumnos: string | null;
};

export type EdicionArancel = { propio: Arancel | null; vigente: Arancel | null };

export function listEdiciones(): Promise<Edicion[]> {
  return apiFetch<Edicion[]>('/ediciones');
}

export function getEdicion(id: number): Promise<Edicion> {
  return apiFetch<Edicion>(`/ediciones/${id}`);
}

export function createEdicion(input: EdicionInput): Promise<Edicion> {
  return apiFetch<Edicion>('/ediciones', { method: 'POST', body: input });
}

export function updateEdicion(
  id: number,
  input: Partial<Omit<EdicionInput, 'propuestaId'>>,
): Promise<Edicion> {
  return apiFetch<Edicion>(`/ediciones/${id}`, { method: 'PATCH', body: input });
}

export function changeEdicionEstado(id: number, estado: EdicionEstado): Promise<Edicion> {
  return apiFetch<Edicion>(`/ediciones/${id}/estado`, { method: 'PUT', body: { estado } });
}

export function getEdicionArancel(id: number): Promise<EdicionArancel> {
  return apiFetch<EdicionArancel>(`/ediciones/${id}/arancel`);
}

export function saveEdicionArancel(id: number, input: ArancelInput): Promise<Arancel> {
  return apiFetch<Arancel>(`/ediciones/${id}/arancel`, { method: 'PUT', body: input });
}

export function listOfertas(edicionId: number): Promise<Oferta[]> {
  return apiFetch<Oferta[]>(`/ediciones/${edicionId}/componentes`);
}

export function createOferta(edicionId: number, input: OfertaInput): Promise<Oferta> {
  return apiFetch<Oferta>(`/ediciones/${edicionId}/componentes`, { method: 'POST', body: input });
}

export function updateOferta(
  edicionId: number,
  ofertaId: number,
  input: Partial<Omit<OfertaInput, 'componenteId'>>,
): Promise<Oferta> {
  return apiFetch<Oferta>(`/ediciones/${edicionId}/componentes/${ofertaId}`, {
    method: 'PATCH',
    body: input,
  });
}

export function listClases(edicionId: number): Promise<Clase[]> {
  return apiFetch<Clase[]>(`/ediciones/${edicionId}/clases`);
}

export function createClase(edicionId: number, input: ClaseInput): Promise<Clase> {
  return apiFetch<Clase>(`/ediciones/${edicionId}/clases`, { method: 'POST', body: input });
}

export function updateClase(id: number, input: Partial<ClaseInput>): Promise<Clase> {
  return apiFetch<Clase>(`/clases/${id}`, { method: 'PATCH', body: input });
}

export function deleteClase(id: number): Promise<void> {
  return apiFetch<void>(`/clases/${id}`, { method: 'DELETE' });
}
