import { type LinkProps, useMatches } from '@tanstack/react-router';
import './route-static-data';

export type BreadcrumbItem = {
  label: string;
  to: LinkProps['to'];
};

/** Migas de pan derivadas de las rutas activas que declaran `staticData.breadcrumb`. */
export function useBreadcrumbs(): BreadcrumbItem[] {
  return useMatches().flatMap((match) => {
    const { breadcrumb } = match.staticData;
    if (!breadcrumb) return [];
    const label =
      typeof breadcrumb === 'function'
        ? (breadcrumb as (loaderData: unknown) => string)(match.loaderData)
        : breadcrumb;
    return [{ label, to: match.pathname as LinkProps['to'] }];
  });
}
