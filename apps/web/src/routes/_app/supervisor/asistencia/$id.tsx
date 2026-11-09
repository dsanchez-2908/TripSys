import { createFileRoute } from '@tanstack/react-router';
import type { EdicionAsistencia } from '../../../../api/asistencia';
import { AsistenciaEdicionPage } from '../../../../features/asistencia/AsistenciaPages';
import { edicionAsistenciaQueryOptions } from '../../../../features/ediciones/ediciones.queries';
import { idParams } from '../../../../lib/route-params';

export const Route = createFileRoute('/_app/supervisor/asistencia/$id')({
  params: idParams,
  staticData: { breadcrumb: (asistencia: EdicionAsistencia) => asistencia.edicion },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(edicionAsistenciaQueryOptions(params.id)),
  component: () => <AsistenciaEdicionPage edicionId={Route.useParams().id} />,
});
