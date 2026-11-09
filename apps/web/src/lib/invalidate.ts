import type { QueryClient } from '@tanstack/react-query';

/**
 * Tras una mutación de negocio (pago, inscripción, cupo…) varias pantallas quedan desactualizadas:
 * se marca todo como viejo salvo la sesión y los catálogos.
 */
export function invalidateBusinessData(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] !== 'me' && query.queryKey[0] !== 'catalogs',
  });
}
