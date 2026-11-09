import { createFileRoute } from '@tanstack/react-router';
import { PageNotFoundNotice } from '../../components/layout/PageErrorNotice';

/** Cualquier ruta inexistente: 404 dentro del shell (la sesión ya la aseguró `_app`). */
export const Route = createFileRoute('/_app/$')({
  staticData: { breadcrumb: 'No encontrado' },
  component: PageNotFoundNotice,
});
