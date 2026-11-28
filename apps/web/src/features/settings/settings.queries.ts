import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listSettings, type Setting, updateSetting } from '../../api/settings';

export const settingsQueryOptions = queryOptions({
  queryKey: ['settings'],
  queryFn: listSettings,
});

/** Horas que tiene un usuario nuevo para elegir su clave definitiva (parámetro, 24 por defecto). */
export function useProvisionalHours(): number {
  const { data } = useQuery({ ...settingsQueryOptions, retry: false });
  const hours = Number(data?.find((setting) => setting.key === 'clave.horasPlazoProvisoria')?.value);
  return Number.isFinite(hours) && hours > 0 ? hours : 24;
}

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
