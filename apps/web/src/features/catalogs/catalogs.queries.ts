import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CatalogInput,
  type CatalogItem,
  type CatalogName,
  createCatalogItem,
  describeCatalogs,
  listCatalog,
  updateCatalogItem,
} from '../../api/catalogs';

export const catalogQueryOptions = (name: CatalogName, all = false) =>
  queryOptions({
    queryKey: ['catalogs', name, all ? 'all' : 'active'],
    queryFn: () => listCatalog(name, all),
    staleTime: 60_000,
  });

export const catalogDescriptionsQueryOptions = queryOptions({
  queryKey: ['catalogs', 'descriptions'],
  queryFn: describeCatalogs,
});

export type SelectOption = { value: string; label: string };

/** Opciones `{ value, label }` de un catálogo activo, para los selects de los formularios. */
export function useCatalogOptions(name: CatalogName): { options: SelectOption[]; items: CatalogItem[] } {
  const { data } = useQuery(catalogQueryOptions(name));
  const items = data ?? [];
  return { items, options: items.map((item) => ({ value: String(item.id), label: item.nombre })) };
}

export function useCreateCatalogItem(name: CatalogName) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CatalogInput) => createCatalogItem(name, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['catalogs', name] }),
  });
}

export function useUpdateCatalogItem(name: CatalogName) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: CatalogInput }) =>
      updateCatalogItem(name, id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['catalogs', name] }),
  });
}
