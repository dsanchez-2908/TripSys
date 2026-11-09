import {
  type QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { redirect, useNavigate } from '@tanstack/react-router';
import {
  changePassword,
  getMe,
  login,
  logout,
  type ChangePasswordInput,
  type LoginInput,
  type Me,
} from '../../api/me';
import { ApiError } from '../../api/http';

export const meQueryOptions = queryOptions({
  queryKey: ['me'],
  queryFn: getMe,
  staleTime: 5 * 60_000,
});

/** Sesión para los `beforeLoad`: un 401 lleva a `/login`; cualquier otro error se propaga. */
export async function ensureMe(queryClient: QueryClient, next?: string): Promise<Me> {
  try {
    return await queryClient.ensureQueryData(meQueryOptions);
  } catch (error) {
    // `next`: ruta a la que volver después de iniciar sesión (login la valida con `safeNextPath`).
    if (error instanceof ApiError && error.status === 401) throw redirect({ to: '/login', search: { next } });
    throw error;
  }
}

/** Como `ensureMe`, pero sin sesión devuelve `null` (rutas públicas). */
export async function peekMe(queryClient: QueryClient): Promise<Me | null> {
  try {
    return await queryClient.ensureQueryData(meQueryOptions);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** Usuario de la sesión; las rutas ya aseguraron la query en `_app`. */
export function useMe(): Me {
  return useSuspenseQuery(meQueryOptions).data;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (me) => {
      queryClient.clear();
      queryClient.setQueryData(meQueryOptions.queryKey, me);
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword(input),
    onSuccess: () =>
      queryClient.setQueryData(meQueryOptions.queryKey, (me) =>
        me ? { ...me, mustChangePassword: false } : me,
      ),
  });
}

/** Cierra la sesión en el API, vacía el caché y vuelve a `/login`. */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.clear();
      return navigate({ to: '/login' });
    },
  });
}
