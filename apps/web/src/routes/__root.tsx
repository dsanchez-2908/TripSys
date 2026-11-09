import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router';
import { RootErrorPage } from '../components/layout/RootErrorPage';

export type RouterContext = {
  queryClient: QueryClient;
};

/**
 * Solo un `Outlet`: los layouts viven en `_app` (shell autenticado) y las páginas públicas
 * (`/login`, `/cambiar-clave`) no tienen shell. Un error de sesión lo muestra `RootErrorPage` a
 * pantalla completa; los de cada pantalla, `PageErrorNotice` dentro del shell.
 */
export const Route = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  errorComponent: RootErrorPage,
});
