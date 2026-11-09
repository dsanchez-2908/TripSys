import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import {
  legajoQueryOptions,
  misInscripcionesQueryOptions,
  perfilQueryOptions,
} from '../../../features/portal-alumno/alumno.queries';
import { LegajoPage } from '../../../features/portal-alumno/LegajoPage';

export const Route = createFileRoute('/_app/alumno/legajo')({
  staticData: { breadcrumb: 'Mi legajo' },
  validateSearch: z.object({
    tab: z.enum(['personal', 'contacto', 'perfil', 'academico']).optional(),
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(legajoQueryOptions),
      context.queryClient.ensureQueryData(perfilQueryOptions),
      context.queryClient.ensureQueryData(misInscripcionesQueryOptions),
    ]),
  component: LegajoRoute,
});

function LegajoRoute() {
  const { tab } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  return (
    <LegajoPage
      tab={tab}
      onTabChange={(next) => navigate({ search: { tab: next }, replace: true })}
    />
  );
}
