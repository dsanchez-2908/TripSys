import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type AccessRequestEstado,
  type AtenderAccessRequestInput,
  attendAccessRequest,
  listAccessRequests,
} from '../../api/solicitudes-acceso';

export const accessRequestsQueryOptions = (estado?: AccessRequestEstado) =>
  queryOptions({
    queryKey: ['access-requests', estado ?? 'todas'],
    queryFn: () => listAccessRequests(estado),
    placeholderData: keepPreviousData,
  });

/** Pendientes: alimenta el badge del menú y el panel de la pantalla. */
export const pendingAccessRequestsQueryOptions = accessRequestsQueryOptions('PENDIENTE');

export function useAttendAccessRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: AtenderAccessRequestInput }) =>
      attendAccessRequest(id, input),
    // Restablecer una clave cambia al usuario: se refresca también su listado.
    onSuccess: () =>
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'access-requests' || query.queryKey[0] === 'users',
      }),
  });
}
