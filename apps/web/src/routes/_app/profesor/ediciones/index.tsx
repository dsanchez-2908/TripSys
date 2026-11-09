import { createFileRoute } from '@tanstack/react-router';
import { MisEdicionesPage } from '../../../../features/portal-profesor/MisEdicionesPage';
import { misEdicionesQueryOptions } from '../../../../features/portal-profesor/profesor.queries';

export const Route = createFileRoute('/_app/profesor/ediciones/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(misEdicionesQueryOptions),
  component: MisEdicionesPage,
});
