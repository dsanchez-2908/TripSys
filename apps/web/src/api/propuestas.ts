import { ApiError, apiFetch } from './http';

export type ModoInscripcion = 'CERRADA' | 'FLEXIBLE';

export const CONSULTAS_MODOS = ['DESHABILITADAS', 'PUBLICAS', 'PRIVADAS'] as const;
export type ConsultasModo = (typeof CONSULTAS_MODOS)[number];

export type Propuesta = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  tipoId: number;
  tipo: string;
  modalidadId: number;
  modalidad: string;
  duracionId: number;
  duracion: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  requisitos: string | null;
  /** Requisitos de beca: vacío = la propuesta no ofrece becas (salvo que la edición los defina). */
  requisitosBeca: string | null;
  /** Consultas de los alumnos sobre la propuesta. */
  consultas: ConsultasModo;
  activa: boolean;
  cantidadComponentes: number;
  createdAt: string;
};

export type PropuestaInput = {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  tipoId: number;
  modalidadId: number;
  duracionId: number;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  requisitos: string | null;
  requisitosBeca: string | null;
  consultas: ConsultasModo;
  activa: boolean;
};

export type Componente = {
  id: number;
  propuestaId: number;
  nombre: string;
  descripcion: string | null;
  obligatorio: boolean;
  orden: number;
  activo: boolean;
};

export type ComponenteInput = Omit<Componente, 'id' | 'propuestaId'>;

export const ARANCEL_TIPOS = ['GRATUITA', 'MATRICULA', 'UNICO', 'CUOTAS', 'OTRA'] as const;
export type ArancelTipo = (typeof ARANCEL_TIPOS)[number];

export type ArancelInput = {
  tipo: ArancelTipo;
  nombre: string;
  importeMatricula: number;
  importeUnico: number;
  cantidadCuotas: number;
  importeCuota: number;
  diaVencimientoCuota: number | null;
};

export type Arancel = ArancelInput & { id: number };

export function listPropuestas(): Promise<Propuesta[]> {
  return apiFetch<Propuesta[]>('/propuestas');
}

export function getPropuesta(id: number): Promise<Propuesta> {
  return apiFetch<Propuesta>(`/propuestas/${id}`);
}

export function createPropuesta(input: PropuestaInput): Promise<Propuesta> {
  return apiFetch<Propuesta>('/propuestas', { method: 'POST', body: input });
}

export function updatePropuesta(id: number, input: Partial<PropuestaInput>): Promise<Propuesta> {
  return apiFetch<Propuesta>(`/propuestas/${id}`, { method: 'PATCH', body: input });
}

export function listComponentes(propuestaId: number): Promise<Componente[]> {
  return apiFetch<Componente[]>(`/propuestas/${propuestaId}/componentes`);
}

export function createComponente(propuestaId: number, input: ComponenteInput): Promise<Componente> {
  return apiFetch<Componente>(`/propuestas/${propuestaId}/componentes`, {
    method: 'POST',
    body: input,
  });
}

export function updateComponente(id: number, input: Partial<ComponenteInput>): Promise<Componente> {
  return apiFetch<Componente>(`/propuestas/componentes/${id}`, { method: 'PATCH', body: input });
}

/** El API responde 404 si la propuesta todavía no tiene arancel: se traduce a `null`. */
export async function getPropuestaArancel(propuestaId: number): Promise<Arancel | null> {
  try {
    return await apiFetch<Arancel>(`/propuestas/${propuestaId}/arancel`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function savePropuestaArancel(propuestaId: number, input: ArancelInput): Promise<Arancel> {
  return apiFetch<Arancel>(`/propuestas/${propuestaId}/arancel`, { method: 'PUT', body: input });
}
