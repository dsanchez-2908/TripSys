import { createFileRoute } from '@tanstack/react-router';
import { misAsistenciasQueryOptions } from '../../../features/portal-alumno/alumno.queries';
import { MisAsistenciasPage } from '../../../features/portal-alumno/MisAsistenciasPage';

export const Route = createFileRoute('/_app/alumno/asistencias')({
  staticData: { breadcrumb: 'Mis asistencias' },
  loader: ({ context }) => context.queryClient.ensureQueryData(misAsistenciasQueryOptions),
  component: MisAsistenciasPage,
});
