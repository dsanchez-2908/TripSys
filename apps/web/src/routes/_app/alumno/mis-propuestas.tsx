import { createFileRoute } from '@tanstack/react-router';
import { misInscripcionesQueryOptions } from '../../../features/portal-alumno/alumno.queries';
import { MisPropuestasPage } from '../../../features/portal-alumno/MisPropuestasPage';

export const Route = createFileRoute('/_app/alumno/mis-propuestas')({
  staticData: { breadcrumb: 'Mis propuestas' },
  loader: ({ context }) => context.queryClient.ensureQueryData(misInscripcionesQueryOptions),
  component: MisPropuestasPage,
});
