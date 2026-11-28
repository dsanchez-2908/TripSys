import { createFileRoute } from '@tanstack/react-router';
import {
  claseRosterQueryOptions,
  estadosAsistenciaQueryOptions,
} from '../../../../../features/asistencia/asistencia.queries';
import { ClaseAsistenciaPage } from '../../../../../features/asistencia/ClaseAsistenciaPage';
import { idParams } from '../../../../../lib/route-params';

export const Route = createFileRoute('/_app/supervisor/clases/$id/asistencia')({
  params: idParams,
  staticData: { breadcrumb: 'Asistencia de la clase' },
  loader: ({ context, params }) =>
    Promise.all([
      // Siempre se pide de nuevo: lo cargado por el profesor debe verse antes de corregir.
      context.queryClient.fetchQuery({ ...claseRosterQueryOptions(params.id), staleTime: 0 }),
      context.queryClient.ensureQueryData(estadosAsistenciaQueryOptions),
    ]),
  component: () => <ClaseAsistenciaPage key={Route.useParams().id} claseId={Route.useParams().id} />,
});
