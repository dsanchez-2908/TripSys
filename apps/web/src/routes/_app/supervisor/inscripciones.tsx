import { createFileRoute } from '@tanstack/react-router';
import { InscripcionesPage } from '../../../features/inscripciones/InscripcionesPage';

export const Route = createFileRoute('/_app/supervisor/inscripciones')({
  staticData: { breadcrumb: 'Inscripciones' },
  component: InscripcionesPage,
});
