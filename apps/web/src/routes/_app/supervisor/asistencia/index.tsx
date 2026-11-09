import { createFileRoute } from '@tanstack/react-router';
import { AsistenciaResumenPage, asistenciaResumenQueryOptions } from '../../../../features/asistencia/AsistenciaPages';

export const Route = createFileRoute('/_app/supervisor/asistencia/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(asistenciaResumenQueryOptions),
  component: AsistenciaResumenPage,
});
