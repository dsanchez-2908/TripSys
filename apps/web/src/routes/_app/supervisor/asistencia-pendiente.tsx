import { createFileRoute } from '@tanstack/react-router';
import { asistenciaPendientesQueryOptions } from '../../../features/asistencia/asistencia.queries';
import { AsistenciaPendientesPage } from '../../../features/asistencia/AsistenciaPendientesPage';

export const Route = createFileRoute('/_app/supervisor/asistencia-pendiente')({
  staticData: { breadcrumb: 'Control de asistencia' },
  loader: ({ context }) => context.queryClient.ensureQueryData(asistenciaPendientesQueryOptions),
  component: AsistenciaPendientesPage,
});
