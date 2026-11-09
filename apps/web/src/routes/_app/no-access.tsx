import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { createFileRoute } from '@tanstack/react-router';
import { LinkButton } from '../../components/LinkButton';
import { homePathOf } from '../../features/session/home-path';

export const Route = createFileRoute('/_app/no-access')({
  staticData: { breadcrumb: 'Sin acceso' },
  component: NoAccessPage,
});

/** Destino cuando el rol no coincide con la sección pedida o no hay portal para el rol. */
function NoAccessPage() {
  const { me } = Route.useRouteContext();
  const home = homePathOf(me);

  return (
    <Paper sx={{ p: 3 }}>
      <Stack spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="h2" sx={{ fontSize: 18 }}>
          No tenés acceso a esta sección
        </Typography>
        <Typography color="text.secondary">
          Tu usuario no tiene permisos para ver esta pantalla. Si lo necesitás, pedile a un
          administrador que revise tu rol.
        </Typography>
        {home !== '/no-access' && (
          <LinkButton to={home} variant="contained">
            Ir al inicio
          </LinkButton>
        )}
      </Stack>
    </Paper>
  );
}
