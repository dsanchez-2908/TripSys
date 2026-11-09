import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import {
  approvePago,
  gestionarFactura,
  getPago,
  getPagosDeAlumno,
  listCuotasVencidas,
  listFacturas,
  listPagos,
  type PagoFilter,
  registerManualPago,
  rejectPago,
} from '../../api/pagos';
import { invalidateBusinessData } from '../../lib/invalidate';

export const pagosQueryOptions = (filter: PagoFilter = {}) =>
  queryOptions({
    queryKey: ['pagos', 'list', filter],
    queryFn: () => listPagos(filter),
    placeholderData: keepPreviousData,
  });

export const pagoQueryOptions = (id: number) =>
  queryOptions({ queryKey: ['pagos', id], queryFn: () => getPago(id) });

export const pagosDeAlumnoQueryOptions = (alumnoId: number) =>
  queryOptions({ queryKey: ['alumnos', alumnoId, 'pagos'], queryFn: () => getPagosDeAlumno(alumnoId) });

export const facturasQueryOptions = (estado?: 'PENDIENTE' | 'GESTIONADA') =>
  queryOptions({
    queryKey: ['facturas', estado ?? 'todas'],
    queryFn: () => listFacturas(estado),
    placeholderData: keepPreviousData,
  });

export const cuotasVencidasQueryOptions = queryOptions({
  queryKey: ['cuotas', 'vencidas'],
  queryFn: listCuotasVencidas,
});

export function useApprovePago() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => approvePago(id),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useRejectPago() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => rejectPago(id, motivo),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useRegisterManualPago() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: registerManualPago,
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}

export function useGestionarFactura() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, observacion }: { id: number; observacion: string | null }) =>
      gestionarFactura(id, observacion),
    onSuccess: () => invalidateBusinessData(queryClient),
  });
}
