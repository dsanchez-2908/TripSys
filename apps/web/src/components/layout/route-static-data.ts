import '@tanstack/react-router';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /**
     * Etiqueta de la ruta en el breadcrumb. Sin etiqueta, la ruta no aparece.
     * Si depende de datos, es una función de lo que devuelve el `loader` de la ruta.
     */
    breadcrumb?: string | ((loaderData: never) => string);
  }
}
