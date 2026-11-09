import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import {
  estadosAsistenciaQueryOptions,
  rosterQueryOptions,
} from '../../../../../features/portal-profesor/profesor.queries';
import { TomarAsistenciaPage } from '../../../../../features/portal-profesor/TomarAsistenciaPage';

export const Route = createFileRoute('/_app/profesor/clases/$id/asistencia')({
  params: { parse: (params) => ({ id: z.coerce.number().int().positive().parse(params.id) }) },
  staticData: { breadcrumb: 'Tomar asistencia' },
  loader: ({ context, params }) =>
    Promise.all([
      // Siempre se pide de nuevo: lo cargado por otro dispositivo debe verse antes de corregir.
      context.queryClient.fetchQuery({ ...rosterQueryOptions(params.id), staleTime: 0 }),
      context.queryClient.ensureQueryData(estadosAsistenciaQueryOptions),
    ]),
  component: AsistenciaRoute,
});

function AsistenciaRoute() {
  const { id } = Route.useParams();
  return <TomarAsistenciaPage key={id} claseId={id} />;
}
