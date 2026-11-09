import { createFileRoute } from '@tanstack/react-router';
import { profesoresQueryOptions } from '../../../features/profesores/profesores.queries';
import { ProfesoresPage } from '../../../features/profesores/ProfesoresPage';

export const Route = createFileRoute('/_app/supervisor/profesores')({
  staticData: { breadcrumb: 'Profesores' },
  loader: ({ context }) => context.queryClient.ensureQueryData(profesoresQueryOptions),
  component: ProfesoresPage,
});
