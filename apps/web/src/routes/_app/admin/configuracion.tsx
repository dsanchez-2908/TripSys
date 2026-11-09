import { createFileRoute } from '@tanstack/react-router';
import { catalogDescriptionsQueryOptions } from '../../../features/catalogs/catalogs.queries';
import { settingsQueryOptions } from '../../../features/settings/settings.queries';
import { SettingsPanel } from '../../../features/settings/SettingsPanel';
import { useSuspenseQuery } from '@tanstack/react-query';

export const Route = createFileRoute('/_app/admin/configuracion')({
  staticData: { breadcrumb: 'Configuración' },
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(settingsQueryOptions),
      context.queryClient.prefetchQuery(catalogDescriptionsQueryOptions),
    ]),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: settings } = useSuspenseQuery(settingsQueryOptions);
  return <SettingsPanel settings={settings} />;
}
