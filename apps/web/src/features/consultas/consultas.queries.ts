import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type ConsultaFilter,
  descartarConsulta,
  getConsulta,
  getConsultasPendientesTotal,
  listConsultas,
  responderConsulta,
} from '../../api/consultas';
import { invalidateBusinessData } from '../../lib/invalidate';

export const consultasQueryOptions = (filter: ConsultaFilter = {}) =>
  queryOptions({
    queryKey: ['consultas', 'lista', filter],
    queryFn: () => listConsultas(filter),
    placeholderData: keepPreviousData,
  });

export const consultaQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['consultas', 'detalle', id], queryFn: () => getConsulta(id) });

/** Pendientes por responder: alimenta el badge del menú. */
export const consultasPendientesTotalQueryOptions = queryOptions({
  queryKey: ['consultas', 'pendientes-total'],
  queryFn: getConsultasPendientesTotal,
});

export const pendingConsultasQueryOptions = consultasQueryOptions({ estado: 'PENDIENTE' });

export function useResponderConsulta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, respuesta }: { id: number; respuesta: string }) => responderConsulta(id, respuesta),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useDescartarConsulta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => descartarConsulta(id),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
