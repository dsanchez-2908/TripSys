import { apiFetch } from './http';

export type CatalogName =
  | 'tipos-propuesta'
  | 'modalidades'
  | 'duraciones'
  | 'medios-pago'
  | 'estados-asistencia'
  | 'condiciones-fiscales'
  | 'becas';

export type CatalogItem = {
  id: number;
  nombre: string;
  activo: boolean;
} & Record<string, string | number | boolean | null>;

export type CatalogDescription = {
  name: CatalogName;
  label: string;
  /** Sin columna de activo el catálogo es fijo (solo lectura). */
  editable: boolean;
  fields: { key: string; kind: 'bool' | 'number' | 'text' }[];
};

export type CatalogInput = { nombre?: string; activo?: boolean } & Record<
  string,
  string | number | boolean | null | undefined
>;

export function describeCatalogs(): Promise<CatalogDescription[]> {
  return apiFetch<CatalogDescription[]>('/catalogos');
}

/** `all` incluye los inactivos (administración); los selectores de formularios piden solo activos. */
export function listCatalog(name: CatalogName, all = false): Promise<CatalogItem[]> {
  return apiFetch<CatalogItem[]>(`/catalogos/${name}${all ? '?todos=true' : ''}`);
}

export function createCatalogItem(name: CatalogName, input: CatalogInput): Promise<CatalogItem> {
  return apiFetch<CatalogItem>(`/catalogos/${name}`, { method: 'POST', body: input });
}

export function updateCatalogItem(
  name: CatalogName,
  id: number,
  input: CatalogInput,
): Promise<CatalogItem> {
  return apiFetch<CatalogItem>(`/catalogos/${name}/${id}`, { method: 'PATCH', body: input });
}
