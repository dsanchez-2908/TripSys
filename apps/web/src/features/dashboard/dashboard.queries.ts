import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { type Dashboard, getDashboard } from '../../api/dashboard';

export const dashboardQueryOptions = queryOptions({
  queryKey: ['dashboard'],
  queryFn: getDashboard,
  staleTime: 30_000,
});

/** Dashboard del rol en curso; el API devuelve un objeto distinto según el rol de la sesión. */
export function useDashboard<R extends Dashboard['role']>(role: R): Extract<Dashboard, { role: R }> {
  const { data } = useSuspenseQuery(dashboardQueryOptions);
  if (data.role !== role) throw new Error(`El dashboard recibido no corresponde al rol ${role}`);
  return data as Extract<Dashboard, { role: R }>;
}
