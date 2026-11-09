import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { getEdicionAsistencia } from '../../api/asistencia';
import {
  changeEdicionEstado,
  type ClaseInput,
  createClase,
  createEdicion,
  createOferta,
  deleteClase,
  type EdicionEstado,
  type EdicionInput,
  getEdicion,
  getEdicionArancel,
  listClases,
  listEdiciones,
  listOfertas,
  type OfertaInput,
  saveEdicionArancel,
  updateClase,
  updateEdicion,
  updateOferta,
} from '../../api/ediciones';
import type { ArancelInput } from '../../api/propuestas';
import { invalidateBusinessData } from '../../lib/invalidate';

export const edicionesQueryOptions = queryOptions({
  queryKey: ['ediciones', 'list'],
  queryFn: listEdiciones,
});

export const edicionQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['ediciones', id], queryFn: () => getEdicion(id) });

export const edicionArancelQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['ediciones', id, 'arancel'], queryFn: () => getEdicionArancel(id) });

export const ofertasQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['ediciones', id, 'ofertas'], queryFn: () => listOfertas(id) });

export const clasesQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['ediciones', id, 'clases'], queryFn: () => listClases(id) });

export const edicionAsistenciaQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['ediciones', id, 'asistencia'], queryFn: () => getEdicionAsistencia(id) });

export function useCreateEdicion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: EdicionInput) => createEdicion(input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUpdateEdicion(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<Omit<EdicionInput, 'propuestaId'>>) => updateEdicion(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useChangeEdicionEstado(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (estado: EdicionEstado) => changeEdicionEstado(id, estado),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useSaveEdicionArancel(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ArancelInput) => saveEdicionArancel(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useCreateOferta(edicionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OfertaInput) => createOferta(edicionId, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUpdateOferta(edicionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ofertaId, input }: { ofertaId: number; input: Partial<Omit<OfertaInput, 'componenteId'>> }) =>
      updateOferta(edicionId, ofertaId, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useCreateClase(edicionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ClaseInput) => createClase(edicionId, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUpdateClase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<ClaseInput> }) => updateClase(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useDeleteClase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteClase(id),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
