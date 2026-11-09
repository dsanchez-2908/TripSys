import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createProfesor,
  listProfesores,
  resetProfesorPassword,
  type UpdateProfesorInput,
  updateProfesor,
} from '../../api/profesores';

export const profesoresQueryOptions = queryOptions({
  queryKey: ['profesores'],
  queryFn: listProfesores,
});

export function useCreateProfesor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProfesor,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profesoresQueryOptions.queryKey }),
  });
}

export function useUpdateProfesor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateProfesorInput }) => updateProfesor(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: profesoresQueryOptions.queryKey }),
  });
}

export const resetProfesorPasswordFn = (id: number) => (password: string) =>
  resetProfesorPassword(id, password);
