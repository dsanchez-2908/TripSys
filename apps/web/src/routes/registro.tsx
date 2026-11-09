import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { RegistroPage } from '../features/registro/RegistroPage';
import { homePathOf } from '../features/session/home-path';
import { peekMe } from '../features/session/session.queries';

export const Route = createFileRoute('/registro')({
  validateSearch: z.object({ next: z.string().optional() }),
  beforeLoad: async ({ context }) => {
    const me = await peekMe(context.queryClient);
    if (!me) return;
    throw redirect({ to: me.mustChangePassword ? '/cambiar-clave' : homePathOf(me) });
  },
  component: RegistroPage,
});
