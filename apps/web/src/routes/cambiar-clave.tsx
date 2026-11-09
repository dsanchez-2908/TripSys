import { createFileRoute } from '@tanstack/react-router';
import { ChangePasswordPage } from '../features/auth/ChangePasswordPage';
import { ensureMe } from '../features/session/session.queries';

/** Sin shell: sirve al cambio obligatorio del primer ingreso y al voluntario. */
export const Route = createFileRoute('/cambiar-clave')({
  beforeLoad: async ({ context }) => ({ me: await ensureMe(context.queryClient) }),
  component: ChangePasswordPage,
});
