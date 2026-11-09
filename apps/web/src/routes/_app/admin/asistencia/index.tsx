import { createFileRoute } from '@tanstack/react-router';
import { AsistenciaResumenPage, asistenciaResumenQueryOptions } from '../../../../features/asistencia/AsistenciaPages';

export const Route = createFileRoute('/_app/admin/asistencia/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(asistenciaResumenQueryOptions),
  component: AsistenciaResumenPage,
});
