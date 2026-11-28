import { queryOptions, useMutation } from '@tanstack/react-query';
import {
  requestAccessHelp,
  requestRecovery,
  resetPassword,
  validateRecoveryToken,
  type AccessRequestInput,
} from '../../api/recovery';

/** El enlace es de un solo uso y vence: nunca se reutiliza ni se reintenta la validación. */
export const recoveryTokenQueryOptions = (token: string) =>
  queryOptions({
    queryKey: ['recovery', 'token', token],
    queryFn: () => validateRecoveryToken(token),
    retry: false,
    // Validar de nuevo tras restablecer devolvería "enlace usado": se consulta una sola vez.
    staleTime: Infinity,
    gcTime: 0,
  });

export function useRequestRecovery() {
  return useMutation({ mutationFn: (identifier: string) => requestRecovery(identifier) });
}

export function useAccessRequest() {
  return useMutation({ mutationFn: (input: AccessRequestInput) => requestAccessHelp(input) });
}

export function useResetPassword(token: string) {
  return useMutation({ mutationFn: (newPassword: string) => resetPassword(token, newPassword) });
}
