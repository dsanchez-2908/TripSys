import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { type ReactNode, Suspense, useState } from 'react';
import { LoadingScreen } from './LoadingScreen';

export type TabDefinition = {
  value: string;
  label: string;
  /** Pestañas que el rol no puede ver se omiten. */
  hidden?: boolean;
  /** Se renderiza solo mientras la pestaña está activa (cada una carga sus datos al abrirse). */
  render: () => ReactNode;
};

/** Pestañas con subrayado: solo monta el contenido de la activa. */
export function TabsView({ tabs, label }: { tabs: TabDefinition[]; label: string }) {
  const visible = tabs.filter((tab) => !tab.hidden);
  const [selected, setSelected] = useState(visible[0]?.value ?? '');
  const current = visible.find((tab) => tab.value === selected) ?? visible[0];
  if (!current) return null;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <Tabs
        value={current.value}
        onChange={(_event, value: string) => setSelected(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label={label}
        sx={{ mb: 2, flexShrink: 0 }}
      >
        {visible.map((tab) => (
          <Tab key={tab.value} value={tab.value} label={tab.label} />
        ))}
      </Tabs>
      <Box role="tabpanel">
        <Suspense fallback={<LoadingScreen variant="inline" />}>{current.render()}</Suspense>
      </Box>
    </Box>
  );
}
