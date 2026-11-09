import { createFileRoute, redirect } from '@tanstack/react-router';
import { homePathOf } from '../../features/session/home-path';

/** `/` no tiene pantalla propia: lleva al portal del rol. */
export const Route = createFileRoute('/_app/')({
  beforeLoad: ({ context }) => {
    throw redirect({ to: homePathOf(context.me) });
  },
});
