import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  cancelInscripcion,
  closeInscripcion,
  createInscripcion,
  getInscripcion,
  type InscripcionFilter,
  listCuotas,
  listInscripcionComponentes,
  listInscripciones,
  selectComponente,
  setComponenteResultado,
  unselectComponente,
} from '../../api/inscripciones';
import { invalidateBusinessData } from '../../lib/invalidate';

export const inscripcionesQueryOptions = (filter: InscripcionFilter = {}) =>
  queryOptions({ queryKey: ['inscripciones', 'list', filter], queryFn: () => listInscripciones(filter) });

export const inscripcionQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['inscripciones', id], queryFn: () => getInscripcion(id) });

export const cuotasQueryOptions = (inscripcionId: number) =>
  queryOptions({
    queryKey: ['inscripciones', inscripcionId, 'cuotas'],
    queryFn: () => listCuotas(inscripcionId),
  });

export const inscripcionComponentesQueryOptions = (inscripcionId: number) =>
  queryOptions({
    queryKey: ['inscripciones', inscripcionId, 'componentes'],
    queryFn: () => listInscripcionComponentes(inscripcionId),
  });

export function useCreateInscripcion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createInscripcion,
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useCancelInscripcion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => cancelInscripcion(id, motivo),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useCloseInscripcion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      estado,
      motivo,
    }: {
      id: number;
      estado: 'FINALIZADA' | 'INCOMPLETA';
      motivo: string | null;
    }) => closeInscripcion(id, estado, motivo),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useSelectComponente(inscripcionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ofertaId: number) => selectComponente(inscripcionId, ofertaId),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUnselectComponente(inscripcionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (seleccionId: number) => unselectComponente(inscripcionId, seleccionId),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useSetComponenteResultado(inscripcionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ seleccionId, estado }: { seleccionId: number; estado: 'APROBADA' | 'INCOMPLETA' }) =>
      setComponenteResultado(inscripcionId, seleccionId, estado),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
