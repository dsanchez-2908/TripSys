import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import type { DetallePropuesta } from '../../../../api/portal-alumno';
import { propuestaQueryOptions } from '../../../../features/portal-alumno/alumno.queries';
import { PropuestaDetalle } from '../../../../features/portal-alumno/PropuestaDetalle';

export const Route = createFileRoute('/_app/alumno/propuestas/$edicionId')({
  params: {
    parse: (params) => ({ edicionId: z.coerce.number().int().positive().parse(params.edicionId) }),
  },
  staticData: { breadcrumb: (propuesta: DetallePropuesta) => propuesta.propuesta },
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(propuestaQueryOptions(params.edicionId)),
  component: PropuestaRoute,
});

function PropuestaRoute() {
  const { edicionId } = Route.useParams();
  return <PropuestaDetalle edicionId={edicionId} />;
}
