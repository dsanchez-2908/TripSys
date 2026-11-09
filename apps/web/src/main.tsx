import '@fontsource/poppins/300.css';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { setSessionHandler } from './api/http';
import { LoadingScreen } from './components/LoadingScreen';
import { PageErrorNotice } from './components/layout/PageErrorNotice';
import { routeTree } from './routeTree.gen';
import { THEME_MODE_STORAGE_KEY, theme } from './theme';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});

const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultErrorComponent: PageErrorNotice,
  defaultPendingComponent: () => <LoadingScreen variant="inline" />,
  defaultPendingMs: 250,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

// Sesión vencida o clave provisoria detectada en cualquier llamada: se resuelve acá, con el router.
setSessionHandler((event) => {
  if (event === 'unauthenticated') {
    queryClient.clear();
    if (router.state.location.pathname !== '/login') void router.navigate({ to: '/login' });
  } else if (router.state.location.pathname !== '/cambiar-clave') {
    queryClient.clear();
    void router.navigate({ to: '/cambiar-clave' });
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme} defaultMode="system" modeStorageKey={THEME_MODE_STORAGE_KEY}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
