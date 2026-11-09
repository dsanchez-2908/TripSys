import { type QueryClient, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  enroll,
  getLegajo,
  getPerfil,
  getPropuesta,
  informarPago,
  listCondicionesFiscales,
  listMediosPago,
  listMisAsistencias,
  listMisInscripciones,
  listMisPagos,
  listPropuestas,
  removeComponente,
  savePerfil,
  selectComponente,
  updateLegajo,
  uploadFoto,
  type InformarPagoInput,
  type LegajoPatch,
  type PerfilInput,
} from '../../api/portal-alumno';

export const legajoQueryOptions = queryOptions({ queryKey: ['alumno', 'legajo'], queryFn: getLegajo });
export const perfilQueryOptions = queryOptions({ queryKey: ['alumno', 'perfil'], queryFn: getPerfil });
export const propuestasQueryOptions = queryOptions({
  queryKey: ['alumno', 'propuestas'],
  queryFn: listPropuestas,
});
export const propuestaQueryOptions = (edicionId: number) =>
  queryOptions({
    queryKey: ['alumno', 'propuestas', edicionId],
    queryFn: () => getPropuesta(edicionId),
  });
export const misInscripcionesQueryOptions = queryOptions({
  queryKey: ['alumno', 'inscripciones'],
  queryFn: listMisInscripciones,
});
export const misPagosQueryOptions = queryOptions({
  queryKey: ['alumno', 'pagos'],
  queryFn: listMisPagos,
});
export const misAsistenciasQueryOptions = queryOptions({
  queryKey: ['alumno', 'asistencias'],
  queryFn: listMisAsistencias,
});
export const mediosPagoQueryOptions = queryOptions({
  queryKey: ['catalogos', 'medios-pago'],
  queryFn: listMediosPago,
  staleTime: 5 * 60_000,
});
export const condicionesFiscalesQueryOptions = queryOptions({
  queryKey: ['catalogos', 'condiciones-fiscales'],
  queryFn: listCondicionesFiscales,
  staleTime: 5 * 60_000,
});

/** Todo lo del portal (y el dashboard) depende de las inscripciones y los pagos: se refresca junto. */
function invalidatePortal(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ['alumno'] }),
    queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
  ]);
}

export function useSaveLegajo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LegajoPatch) => updateLegajo(input),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useSavePerfil() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PerfilInput) => savePerfil(input),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useUploadFoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadFoto(file),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useEnroll() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (edicionId: number) => enroll(edicionId),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useSelectComponente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ inscripcionId, ofertaId }: { inscripcionId: number; ofertaId: number }) =>
      selectComponente(inscripcionId, ofertaId),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useRemoveComponente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ inscripcionId, seleccionId }: { inscripcionId: number; seleccionId: number }) =>
      removeComponente(inscripcionId, seleccionId),
    onSuccess: () => invalidatePortal(queryClient),
  });
}

export function useInformarPago() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: InformarPagoInput) => informarPago(input),
    onSuccess: () => invalidatePortal(queryClient),
  });
}
