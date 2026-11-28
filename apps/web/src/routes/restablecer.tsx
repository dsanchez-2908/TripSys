import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { RestablecerPage } from '../features/auth/RestablecerPage';

/** Pública y sin redirección por sesión: el enlace del mail funciona aunque haya otra sesión abierta. */
export const Route = createFileRoute('/restablecer')({
  validateSearch: z.object({ token: z.string().optional().catch(undefined) }),
  component: RestablecerPage,
});
