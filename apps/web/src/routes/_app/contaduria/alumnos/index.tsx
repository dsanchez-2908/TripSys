import { createFileRoute } from '@tanstack/react-router';
import { alumnosQueryOptions } from '../../../../features/alumnos/alumnos.queries';
import { AlumnosPage } from '../../../../features/alumnos/AlumnosPage';

export const Route = createFileRoute('/_app/contaduria/alumnos/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(alumnosQueryOptions),
  component: AlumnosPage,
});
