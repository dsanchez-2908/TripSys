import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import { useQuery } from '@tanstack/react-query';
import { Plus, ListFilter } from 'lucide-react';
import { useState } from 'react';
import type { PagoEstado } from '../../api/pagos';
import { LinkButton } from '../../components/LinkButton';
import { PageActions } from '../../components/layout/PageActions';
import { useMe } from '../session/session.queries';
import { ManualPagoDialog } from './ManualPagoDialog';
import { PagoDetailDrawer } from './PagoDetailDrawer';
import { pagosQueryOptions } from './pagos.queries';
import { canOperatePagos, consultaPagosTo } from './pagos.rules';
import { PagosTable } from './PagosTable';

const TABS: { value: PagoEstado; label: string }[] = [
  { value: 'PENDIENTE', label: 'Pendientes de validar' },
  { value: 'APROBADO', label: 'Aprobados' },
  { value: 'RECHAZADO', label: 'Rechazados' },
];

/** Pagos informados: Administración y Contaduría validan y registran; Supervisión consulta. */
export function PagosPage() {
  const { role } = useMe();
  const [estado, setEstado] = useState<PagoEstado>('PENDIENTE');
  const [openId, setOpenId] = useState<number | null>(null);
  const { data, isFetching, error } = useQuery(pagosQueryOptions({ estado }));

  if (error) throw error;

  return (
    <>
      <PageActions>
        <LinkButton to={consultaPagosTo(role)} variant="outlined" startIcon={<ListFilter size={16} />}>
          Consulta avanzada
        </LinkButton>
        {canOperatePagos(role) && (
          <Button
            variant="contained"
            startIcon={<Plus size={16} />}
            onClick={() => ManualPagoDialog.call({})}
          >
            Registrar pago
          </Button>
        )}
      </PageActions>
      <Stack sx={{ flex: 1, minHeight: 0 }}>
        <Tabs
          value={estado}
          onChange={(_event, value: PagoEstado) => setEstado(value)}
          aria-label="Estado de los pagos"
          variant="scrollable"
          scrollButtons="auto"
          sx={{ mb: 2, flexShrink: 0 }}
        >
          {TABS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
        <PagosTable pagos={data ?? []} role={role} loading={isFetching} onOpen={setOpenId} />
      </Stack>
      <PagoDetailDrawer pagoId={openId} onClose={() => setOpenId(null)} />
      <ManualPagoDialog />
    </>
  );
}
