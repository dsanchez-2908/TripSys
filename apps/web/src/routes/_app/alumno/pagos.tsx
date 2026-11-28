import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import {
  condicionesFiscalesQueryOptions,
  datosTransferenciaQueryOptions,
  mediosPagoQueryOptions,
  misInscripcionesQueryOptions,
  misPagosQueryOptions,
} from '../../../features/portal-alumno/alumno.queries';
import { MisPagosPage } from '../../../features/portal-alumno/MisPagosPage';

export const Route = createFileRoute('/_app/alumno/pagos')({
  staticData: { breadcrumb: 'Mis pagos' },
  // `inscripcion` / `cuota`: abren el formulario «Informar pago» con esa cuota elegida.
  validateSearch: z.object({
    inscripcion: z.coerce.number().int().positive().optional(),
    cuota: z.coerce.number().int().positive().optional(),
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(misPagosQueryOptions),
      context.queryClient.ensureQueryData(misInscripcionesQueryOptions),
      context.queryClient.prefetchQuery(mediosPagoQueryOptions),
      context.queryClient.prefetchQuery(condicionesFiscalesQueryOptions),
      context.queryClient.prefetchQuery(datosTransferenciaQueryOptions),
    ]),
  component: PagosRoute,
});

function PagosRoute() {
  const { inscripcion, cuota } = Route.useSearch();
  return <MisPagosPage inscripcionId={inscripcion} cuotaId={cuota} />;
}
