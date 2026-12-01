import { apiFetch } from './http';
import { buildQuery } from './query';

export type ListaEsperaEdicion = {
  edicionId: number;
  edicion: string;
  estado: string;
  inicio: string;
  /** `null` = sin límite. */
  cupoMaximo: number | null;
  ocupados: number;
  enEspera: number;
};

export type ListaEsperaPropuesta = {
  propuestaId: number;
  propuesta: string;
  totalEnEspera: number;
  ediciones: ListaEsperaEdicion[];
};

export type ListaEsperaContacto = {
  alumnoId: number;
  alumno: string;
  email: string | null;
  telefono: string | null;
  propuestaId: number;
  propuesta: string;
  edicionId: number;
  edicion: string;
  orden: number;
};

export type ListaEsperaContactosFilter = { propuestaId?: number; edicionId?: number };

export function getListaEsperaResumen(): Promise<ListaEsperaPropuesta[]> {
  return apiFetch<ListaEsperaPropuesta[]>('/inscripciones/lista-espera/resumen');
}

export function listListaEsperaContactos(
  filter: ListaEsperaContactosFilter = {},
): Promise<ListaEsperaContacto[]> {
  return apiFetch<ListaEsperaContacto[]>(
    `/inscripciones/lista-espera/contactos${buildQuery(filter)}`,
  );
}
