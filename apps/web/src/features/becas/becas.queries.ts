import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type AprobarBecaInput,
  approveSolicitudBeca,
  getSolicitudBeca,
  listSolicitudesBeca,
  rejectSolicitudBeca,
  type SolicitudBecaFilter,
} from '../../api/becas';
import { invalidateBusinessData } from '../../lib/invalidate';

export const solicitudesBecaQueryOptions = (filter: SolicitudBecaFilter = {}) =>
  queryOptions({
    queryKey: ['becas', 'solicitudes', filter],
    queryFn: () => listSolicitudesBeca(filter),
    placeholderData: keepPreviousData,
  });

export const solicitudBecaQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['becas', 'solicitudes', 'detalle', id], queryFn: () => getSolicitudBeca(id) });

export const pendingSolicitudesBecaQueryOptions = solicitudesBecaQueryOptions({ estado: 'PENDIENTE' });

export function useApproveSolicitudBeca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: AprobarBecaInput }) =>
      approveSolicitudBeca(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useRejectSolicitudBeca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => rejectSolicitudBeca(id, motivo),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
