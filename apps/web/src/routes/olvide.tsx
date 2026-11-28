import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { OlvidePage } from '../features/auth/OlvidePage';
import { homePathOf } from '../features/session/home-path';
import { peekMe } from '../features/session/session.queries';

export const Route = createFileRoute('/olvide')({
  // `vista=ayuda`: formulario de pedido de ayuda a Administración (sin email).
  validateSearch: z.object({ vista: z.enum(['ayuda']).optional().catch(undefined) }),
  beforeLoad: async ({ context }) => {
    const me = await peekMe(context.queryClient);
    if (!me) return;
    throw redirect({ to: me.mustChangePassword ? '/cambiar-clave' : homePathOf(me) });
  },
  component: OlvidePage,
});
