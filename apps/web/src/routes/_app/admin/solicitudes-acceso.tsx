import { createFileRoute } from '@tanstack/react-router';
import { SolicitudesAccesoPage } from '../../../features/solicitudes-acceso/SolicitudesAccesoPage';

export const Route = createFileRoute('/_app/admin/solicitudes-acceso')({
  staticData: { breadcrumb: 'Solicitudes de acceso' },
  component: SolicitudesAccesoPage,
});
