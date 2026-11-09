import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { AppLayout } from '../components/AppLayout';
import { visibleNavItems } from '../components/layout/navigation';
import { ensureMe, useMe } from '../features/session/session.queries';

/**
 * Layout autenticado (pathless): asegura la sesión con `GET /me`, expone `context.me`, fuerza el
 * cambio de clave provisoria y monta el shell compartido con el menú del rol. Cada portal
 * (`/admin`, `/supervisor`, ...) es un hijo que solo verifica el rol.
 */
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    const me = await ensureMe(context.queryClient, location.href);
    if (me.mustChangePassword) throw redirect({ to: '/cambiar-clave' });
    return { me };
  },
  component: AppShell,
});

function AppShell() {
  const me = useMe();
  return (
    <AppLayout navItems={visibleNavItems(me.role)}>
      <Outlet />
    </AppLayout>
  );
}
