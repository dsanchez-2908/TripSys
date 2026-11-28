import { createFileRoute } from '@tanstack/react-router';
import { alumnosSearchQueryOptions } from '../../../../features/alumnos/alumnos.queries';
import { AlumnosPage } from '../../../../features/alumnos/AlumnosPage';

export const Route = createFileRoute('/_app/contaduria/alumnos/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(alumnosSearchQueryOptions()),
  component: AlumnosPage,
});
