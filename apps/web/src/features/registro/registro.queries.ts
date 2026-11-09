import { useMutation, useQueryClient } from '@tanstack/react-query';
import { registerStudent, type RegisterInput } from '../../api/portal-alumno';
import { meQueryOptions } from '../session/session.queries';

/** El registro deja la sesión iniciada: se guarda el `Me` devuelto igual que al ingresar. */
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInput) => registerStudent(input),
    onSuccess: (me) => {
      queryClient.clear();
      queryClient.setQueryData(meQueryOptions.queryKey, me);
    },
  });
}
