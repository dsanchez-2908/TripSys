import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { listSettings, type Setting, updateSetting } from '../../api/settings';

export const settingsQueryOptions = queryOptions({
  queryKey: ['settings'],
  queryFn: listSettings,
});

/** Guarda un parámetro y refleja la respuesta en el caché sin recargar la lista. */
export function useUpdateSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) => updateSetting(key, value),
    onSuccess: (saved) =>
      queryClient.setQueryData<Setting[]>(settingsQueryOptions.queryKey, (current) =>
        current?.map((setting) => (setting.key === saved.key ? saved : setting)),
      ),
  });
}
