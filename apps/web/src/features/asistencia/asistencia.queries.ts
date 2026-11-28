import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getAsistenciaPendientes,
  getClaseRoster,
  listClasesAsistencia,
  listEstadosAsistenciaCatalogo,
  saveClaseAsistencia,
} from '../../api/asistencia';
import type { RegistroAsistencia } from '../../api/portal-profesor';
import { invalidateBusinessData } from '../../lib/invalidate';

export const asistenciaPendientesQueryOptions = queryOptions({
  queryKey: ['asistencia', 'pendientes'],
  queryFn: getAsistenciaPendientes,
});

export const clasesAsistenciaQueryOptions = (edicionId: number) =>
  queryOptions({
    queryKey: ['ediciones', edicionId, 'clases-asistencia'],
    queryFn: () => listClasesAsistencia(edicionId),
  });

export const claseRosterQueryOptions = (claseId: number) =>
  queryOptions({
    queryKey: ['asistencia', 'clases', claseId, 'roster'],
    queryFn: () => getClaseRoster(claseId),
  });

/** Misma key que el portal del profesor: comparten caché (el catálogo es el mismo). */
export const estadosAsistenciaQueryOptions = queryOptions({
  queryKey: ['catalogos', 'estados-asistencia'],
  queryFn: listEstadosAsistenciaCatalogo,
  staleTime: 5 * 60_000,
});

export function useSaveClaseAsistencia(claseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (registros: RegistroAsistencia[]) => saveClaseAsistencia(claseId, registros),
    onSuccess: (roster) => {
      queryClient.setQueryData(claseRosterQueryOptions(claseId).queryKey, roster);
      return invalidateBusinessData(queryClient);
    },
  });
}
