import { createFileRoute, Outlet } from '@tanstack/react-router';

/** Layout de «Próximas clases»: también contiene la pantalla de tomar asistencia. */
export const Route = createFileRoute('/_app/profesor/clases')({
  staticData: { breadcrumb: 'Próximas clases' },
  component: Outlet,
});
