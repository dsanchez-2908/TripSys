import { createFileRoute } from '@tanstack/react-router';
import type { Alumno } from '../../../../api/alumnos';
import { AlumnoLegajoPage } from '../../../../features/alumnos/AlumnoLegajoPage';
import { alumnoQueryOptions } from '../../../../features/alumnos/alumnos.queries';
import { idParams } from '../../../../lib/route-params';

export const Route = createFileRoute('/_app/contaduria/alumnos/$id')({
  params: idParams,
  staticData: { breadcrumb: (alumno: Alumno) => `${alumno.apellido}, ${alumno.nombre}` },
  loader: ({ context, params }) => context.queryClient.ensureQueryData(alumnoQueryOptions(params.id)),
  component: () => <AlumnoLegajoPage id={Route.useParams().id} />,
});
