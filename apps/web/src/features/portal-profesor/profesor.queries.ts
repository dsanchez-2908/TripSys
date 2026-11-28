import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getResumenAsistencia,
  getRoster,
  listEstadosAsistencia,
  listMisClasesDeEdicion,
  listMisEdiciones,
  listProximasClases,
  saveAsistencia,
  type RegistroAsistencia,
} from '../../api/portal-profesor';

export const misEdicionesQueryOptions = queryOptions({
  queryKey: ['profesor', 'ediciones'],
  queryFn: listMisEdiciones,
});

export const misClasesQueryOptions = (edicionId: number) =>
  queryOptions({
    queryKey: ['profesor', 'ediciones', edicionId, 'clases'],
    queryFn: () => listMisClasesDeEdicion(edicionId),
  });

export const resumenAsistenciaQueryOptions = (edicionId: number) =>
  queryOptions({
    queryKey: ['profesor', 'ediciones', edicionId, 'asistencia'],
    queryFn: () => getResumenAsistencia(edicionId),
  });

export const proximasClasesQueryOptions = (limite: number) =>
  queryOptions({
    queryKey: ['profesor', 'proximas', limite],
    queryFn: () => listProximasClases(limite),
  });

export const rosterQueryOptions = (claseId: number) =>
  queryOptions({
    queryKey: ['profesor', 'clases', claseId, 'asistencia'],
    queryFn: () => getRoster(claseId),
  });

export const estadosAsistenciaQueryOptions = queryOptions({
  queryKey: ['catalogos', 'estados-asistencia'],
  queryFn: listEstadosAsistencia,
  staleTime: 5 * 60_000,
});

export function useSaveAsistencia(claseId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (registros: RegistroAsistencia[]) => saveAsistencia(claseId, registros),
    onSuccess: (roster) => {
      queryClient.setQueryData(rosterQueryOptions(claseId).queryKey, roster);
      // Próximas clases, clases de la edición, resumen y dashboard cambian al cargar la asistencia.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['profesor'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });
}
