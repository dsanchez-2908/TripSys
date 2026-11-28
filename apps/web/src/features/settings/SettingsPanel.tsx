import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { Suspense, useState } from 'react';
import type { Setting } from '../../api/settings';
import { LoadingScreen } from '../../components/LoadingScreen';
import { CatalogosPanel } from '../catalogs/CatalogosPanel';
import { SettingRow } from './SettingRow';
import { groupSettings } from './settings.rules';

const CATALOGS_TAB = 'CATALOGOS';

/** Parámetros agrupados en pestañas por `group` (cada fila se guarda por separado) y la pestaña de catálogos. */
export function SettingsPanel({ settings }: { settings: Setting[] }) {
  const tabs = groupSettings(settings);
  const [selected, setSelected] = useState(tabs[0]?.group ?? CATALOGS_TAB);
  const current = tabs.find((tab) => tab.group === selected);

  return (
    <>
      <Tabs
        value={current?.group ?? CATALOGS_TAB}
        onChange={(_event, value: string) => setSelected(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label="Grupos de parámetros"
        sx={{ mb: 2 }}
      >
        {tabs.map((tab) => (
          <Tab key={tab.group} value={tab.group} label={tab.label} />
        ))}
        <Tab value={CATALOGS_TAB} label="Catálogos" />
      </Tabs>
      {current ? (
        <>
          {current.group === 'PAGOS' && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Alias, CBU, titular y banco son los datos de la cuenta a la que los alumnos
              transfieren: los ven al informar un pago por transferencia.
            </Alert>
          )}
          <Paper sx={{ px: { xs: 2, sm: 3 } }}>
            {current.settings.map((setting) => (
              <SettingRow key={setting.key} setting={setting} />
            ))}
          </Paper>
        </>
      ) : (
        <Suspense fallback={<LoadingScreen variant="inline" />}>
          <CatalogosPanel />
        </Suspense>
      )}
    </>
  );
}
