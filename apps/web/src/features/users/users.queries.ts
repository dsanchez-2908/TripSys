import { keepPreviousData, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  type CreateUserInput,
  createUser,
  listUsers,
  resetUserPassword,
  type UpdateUserInput,
  type UserFilter,
  updateUser,
} from '../../api/users';

const USERS_KEY = ['users'] as const;

/** Todos los roles; el rol y la búsqueda los resuelve el servidor y van en la query key. */
export const usersQueryOptions = (filter: UserFilter = {}) =>
  queryOptions({
    queryKey: [...USERS_KEY, filter],
    queryFn: () => listUsers(filter),
    placeholderData: keepPreviousData,
  });

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) => updateUser(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

export function useResetUserPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, provisionalPassword }: { id: number; provisionalPassword: string }) =>
      resetUserPassword(id, provisionalPassword),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  });
}
