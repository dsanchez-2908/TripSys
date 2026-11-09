import { createFileRoute } from '@tanstack/react-router';
import { InscripcionesPage } from '../../../features/inscripciones/InscripcionesPage';

export const Route = createFileRoute('/_app/contaduria/inscripciones')({
  staticData: { breadcrumb: 'Inscripciones' },
  component: InscripcionesPage,
});
