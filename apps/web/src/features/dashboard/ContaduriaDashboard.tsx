import { Banknote, FileText, TriangleAlert } from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { formatDate, formatMoney } from '../../lib/format';
import { useMe } from '../session/session.queries';
import {
  DashButton,
  DashLink,
  DashboardGreeting,
  DashboardPage,
  ListRow,
  ListSection,
  StatGrid,
  TwoColumns,
} from './dashboard-parts';
import { useDashboard } from './dashboard.queries';

export function ContaduriaDashboard() {
  const me = useMe();
  const data = useDashboard('CONTADURIA');

  return (
    <DashboardPage>
      <DashboardGreeting nombre={me.nombre} />
      <StatGrid>
        <StatCard
          label="Pagos por validar"
          value={data.pagosPendientesValidar.total}
          icon={Banknote}
          caption={<DashLink to="/contaduria/pagos">Ir a pagos</DashLink>}
        />
        <StatCard
          label="Facturas pendientes"
          value={data.facturasPendientes.total}
          icon={FileText}
          caption={<DashLink to="/contaduria/facturas">Ver solicitudes</DashLink>}
        />
        <StatCard
          label="Cuotas vencidas"
          value={data.cuotasVencidas.total}
          icon={TriangleAlert}
          caption={<DashLink to="/contaduria/cuotas-vencidas">Ver cuotas vencidas</DashLink>}
        />
      </StatGrid>

      <TwoColumns>
        <ListSection
          title="Pagos pendientes de validar"
          empty="No hay pagos esperando validación."
          isEmpty={data.pagosPendientesValidar.ultimos.length === 0}
          seeAll={{ to: '/contaduria/pagos' }}
        >
          {data.pagosPendientesValidar.ultimos.map((pago) => (
            <ListRow
              key={pago.id}
              title={pago.alumno}
              subtitle={`${pago.propuesta} · ${pago.concepto ?? 'Pago'} · ${formatDate(pago.fecha)}`}
              end={
                <>
                  <span>{formatMoney(pago.importe)}</span>
                  <br />
                  <DashButton to={`/pagos/${pago.id}/validar`} variant="outlined">
                    Validar
                  </DashButton>
                </>
              }
            />
          ))}
        </ListSection>

        <ListSection
          title="Solicitudes de factura pendientes"
          empty="No hay facturas por gestionar."
          isEmpty={data.facturasPendientes.ultimas.length === 0}
          seeAll={{ to: '/contaduria/facturas' }}
        >
          {data.facturasPendientes.ultimas.map((factura) => (
            <ListRow
              key={factura.id}
              title={factura.razonSocial}
              subtitle={`${factura.alumno} · ${factura.propuesta} · ${factura.tipoDocumento} ${factura.numeroDocumento}`}
              end={formatMoney(factura.importe)}
            />
          ))}
        </ListSection>
      </TwoColumns>

      <ListSection
        title="Cuotas vencidas"
        empty="No hay cuotas vencidas."
        isEmpty={data.cuotasVencidas.ultimas.length === 0}
        seeAll={{ to: '/contaduria/cuotas-vencidas' }}
      >
        {data.cuotasVencidas.ultimas.map((cuota) => (
          <ListRow
            key={cuota.id}
            title={cuota.alumno}
            subtitle={`${cuota.propuesta} · ${cuota.edicion} · ${cuota.concepto}`}
            end={
              <>
                <span>{formatMoney(cuota.importe)}</span>
                <br />
                <StateChip tone="error" label={`Venció el ${formatDate(cuota.vencimiento)}`} />
              </>
            }
          />
        ))}
      </ListSection>
    </DashboardPage>
  );
}
