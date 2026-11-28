import { apiFetch } from './http';
import { buildQuery } from './query';

export type AccessRequestEstado = 'PENDIENTE' | 'ATENDIDA';

export type AccessRequest = {
  id: number;
  nombre: string;
  contacto: string;
  identificador: string | null;
  mensaje: string | null;
  estado: AccessRequestEstado;
  usuarioObjetivoId: number | null;
  usuarioObjetivo: string | null;
  atendidaPor: string | null;
  atendidaAt: string | null;
  observacion: string | null;
  createdAt: string;
};

/** Con `usuarioId` + `provisionalPassword` restablece esa clave; sin ellos solo marca la solicitud atendida. */
export type AtenderAccessRequestInput = {
  usuarioId?: number;
  provisionalPassword?: string;
  observacion?: string;
};

export function listAccessRequests(estado?: AccessRequestEstado): Promise<AccessRequest[]> {
  return apiFetch<AccessRequest[]>(`/solicitudes-acceso${buildQuery({ estado })}`);
}

export function attendAccessRequest(
  id: number,
  input: AtenderAccessRequestInput,
): Promise<AccessRequest> {
  return apiFetch<AccessRequest>(`/solicitudes-acceso/${id}/atender`, {
    method: 'POST',
    body: input,
  });
}
