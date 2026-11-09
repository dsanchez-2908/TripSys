import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import type { EdicionAsistencia } from '../../../../api/portal-profesor';
import { EdicionDetallePage } from '../../../../features/portal-profesor/EdicionDetallePage';
import {
  misClasesQueryOptions,
  misEdicionesQueryOptions,
  resumenAsistenciaQueryOptions,
} from '../../../../features/portal-profesor/profesor.queries';

export const Route = createFileRoute('/_app/profesor/ediciones/$id')({
  params: { parse: (params) => ({ id: z.coerce.number().int().positive().parse(params.id) }) },
  staticData: { breadcrumb: (resumen: EdicionAsistencia) => resumen.edicion },
  loader: async ({ context, params }) => {
    const [, , resumen] = await Promise.all([
      context.queryClient.ensureQueryData(misEdicionesQueryOptions),
      context.queryClient.ensureQueryData(misClasesQueryOptions(params.id)),
      context.queryClient.ensureQueryData(resumenAsistenciaQueryOptions(params.id)),
    ]);
    return resumen;
  },
  component: EdicionRoute,
});

function EdicionRoute() {
  const { id } = Route.useParams();
  return <EdicionDetallePage edicionId={id} />;
}
