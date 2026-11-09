import { createFileRoute } from '@tanstack/react-router';
import type { Propuesta } from '../../../../api/propuestas';
import { PropuestaDetailPage } from '../../../../features/propuestas/PropuestaDetailPage';
import { propuestaQueryOptions } from '../../../../features/propuestas/propuestas.queries';
import { idParams } from '../../../../lib/route-params';

export const Route = createFileRoute('/_app/supervisor/propuestas/$id')({
  params: idParams,
  staticData: { breadcrumb: (propuesta: Propuesta) => propuesta.nombre },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(propuestaQueryOptions(params.id)),
  component: () => <PropuestaDetailPage id={Route.useParams().id} />,
});
