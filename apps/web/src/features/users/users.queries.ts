import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type CreateUserInput,
  createUser,
  listUsers,
  resetUserPassword,
  type UpdateUserInput,
  updateUser,
} from '../../api/users';

export const usersQueryOptions = queryOptions({
  queryKey: ['users'],
  queryFn: listUsers,
});

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryOptions.queryKey }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) => updateUser(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryOptions.queryKey }),
  });
}

export function useResetUserPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, provisionalPassword }: { id: number; provisionalPassword: string }) =>
      resetUserPassword(id, provisionalPassword),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryOptions.queryKey }),
  });
}
