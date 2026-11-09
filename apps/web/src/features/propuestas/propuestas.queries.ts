import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type ArancelInput,
  type ComponenteInput,
  createComponente,
  createPropuesta,
  getPropuesta,
  getPropuestaArancel,
  listComponentes,
  listPropuestas,
  type PropuestaInput,
  savePropuestaArancel,
  updateComponente,
  updatePropuesta,
} from '../../api/propuestas';
import { invalidateBusinessData } from '../../lib/invalidate';

export const propuestasQueryOptions = queryOptions({
  queryKey: ['propuestas', 'list'],
  queryFn: listPropuestas,
});

export const propuestaQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['propuestas', id], queryFn: () => getPropuesta(id) });

export const componentesQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['propuestas', id, 'componentes'], queryFn: () => listComponentes(id) });

export const propuestaArancelQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['propuestas', id, 'arancel'], queryFn: () => getPropuestaArancel(id) });

export function useCreatePropuesta() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PropuestaInput) => createPropuesta(input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUpdatePropuesta(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<PropuestaInput>) => updatePropuesta(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useCreateComponente(propuestaId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ComponenteInput) => createComponente(propuestaId, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useUpdateComponente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<ComponenteInput> }) =>
      updateComponente(id, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useSavePropuestaArancel(propuestaId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ArancelInput) => savePropuestaArancel(propuestaId, input),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
