import { createFileRoute } from '@tanstack/react-router';
import { misClasesQueryOptions } from '../../../features/portal-alumno/alumno.queries';
import { MisClasesPage } from '../../../features/portal-alumno/MisClasesPage';

export const Route = createFileRoute('/_app/alumno/mis-clases')({
  staticData: { breadcrumb: 'Mis clases' },
  loader: ({ context }) => context.queryClient.ensureQueryData(misClasesQueryOptions),
  component: MisClasesPage,
});
