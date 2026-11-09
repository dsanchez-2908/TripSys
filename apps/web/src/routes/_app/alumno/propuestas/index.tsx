import { createFileRoute } from '@tanstack/react-router';
import { propuestasQueryOptions } from '../../../../features/portal-alumno/alumno.queries';
import { PropuestasPage } from '../../../../features/portal-alumno/PropuestasPage';

export const Route = createFileRoute('/_app/alumno/propuestas/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(propuestasQueryOptions),
  component: PropuestasPage,
});
