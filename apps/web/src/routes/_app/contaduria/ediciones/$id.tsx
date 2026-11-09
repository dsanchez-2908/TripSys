import { createFileRoute } from '@tanstack/react-router';
import type { Edicion } from '../../../../api/ediciones';
import { EdicionDetailPage } from '../../../../features/ediciones/EdicionDetailPage';
import { edicionQueryOptions } from '../../../../features/ediciones/ediciones.queries';
import { idParams } from '../../../../lib/route-params';

export const Route = createFileRoute('/_app/contaduria/ediciones/$id')({
  params: idParams,
  staticData: { breadcrumb: (edicion: Edicion) => edicion.nombre },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(edicionQueryOptions(params.id)),
  component: () => <EdicionDetailPage id={Route.useParams().id} />,
});
