import { Banknote, CalendarRange, ClipboardList, Users } from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { lugaresLibresText } from '../../lib/cupo';
import { formatDate, formatMoney } from '../../lib/format';
import { INSCRIPCION_BADGES } from '../portal-alumno/portal-alumno.rules';
import { useMe } from '../session/session.queries';
import {
  DashButton,
  DashLink,
  DashboardGreeting,
  DashboardPage,
  ListRow,
  ListSection,
  OccupancyBar,
  StatGrid,
  TwoColumns,
} from './dashboard-parts';
import { useDashboard } from './dashboard.queries';
import {
  AsistenciaPendientePanel,
  BecasPendientesPanel,
  ConsultasPendientesPanel,
  ListaEsperaPanel,
} from './dashboard-panels';

export function AdminDashboard() {
  const me = useMe();
  const data = useDashboard('ADMINISTRADOR');

  return (
    <DashboardPage>
      <DashboardGreeting nombre={me.nombre} />
      <StatGrid>
        <StatCard
          label="Alumnos activos"
          value={data.alumnosActivos}
          icon={Users}
          caption={<DashLink to="/admin/alumnos">Ver alumnos</DashLink>}
        />
        <StatCard
          label="Pagos por validar"
          value={data.pagosPendientesValidar.total}
          icon={Banknote}
          caption={<DashLink to="/admin/pagos">Ir a pagos</DashLink>}
        />
        <StatCard
          label="Inscripciones recientes"
          value={data.inscripcionesRecientes.length}
          icon={ClipboardList}
          caption={<DashLink to="/admin/inscripciones">Ver inscripciones</DashLink>}
        />
        <StatCard
          label="Ediciones con cupo"
          value={data.edicionesConCupoTotal}
          icon={CalendarRange}
          caption={<DashLink to="/admin/ediciones">Ver ediciones</DashLink>}
        />
      </StatGrid>

      <TwoColumns>
        <ListSection
          title="Pagos pendientes de validar"
          empty="No hay pagos esperando validación."
          isEmpty={data.pagosPendientesValidar.ultimos.length === 0}
          seeAll={{ to: '/admin/pagos' }}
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
          title="Inscripciones recientes"
          empty="Todavía no hay inscripciones."
          isEmpty={data.inscripcionesRecientes.length === 0}
          seeAll={{ to: '/admin/inscripciones' }}
        >
          {data.inscripcionesRecientes.map((inscripcion) => (
            <ListRow
              key={inscripcion.id}
              title={inscripcion.alumno}
              subtitle={`${inscripcion.propuesta} · ${inscripcion.edicion} · ${formatDate(inscripcion.inscripcionAt)}`}
              end={<StateChip {...INSCRIPCION_BADGES[inscripcion.estado]} />}
            />
          ))}
        </ListSection>
      </TwoColumns>

      <ListSection
        title="Ediciones con cupo disponible"
        empty="No hay ediciones abiertas con lugares libres."
        isEmpty={data.edicionesConCupo.length === 0}
        seeAll={{ to: '/admin/ediciones' }}
      >
        {data.edicionesConCupo.map((edicion) => (
          <ListRow
            key={edicion.id}
            title={edicion.propuesta}
            subtitle={`${edicion.nombre} · ${formatDate(edicion.inicio)} al ${formatDate(edicion.fin)} · ${lugaresLibresText(edicion.disponibles)}`}
            end={<OccupancyBar ocupados={edicion.ocupados} cupo={edicion.cupoMaximo} />}
          />
        ))}
      </ListSection>

      <TwoColumns>
        <BecasPendientesPanel data={data.becasPendientes} base="/admin" />
        <ConsultasPendientesPanel data={data.consultasPendientes} base="/admin" />
      </TwoColumns>
      <TwoColumns>
        <AsistenciaPendientePanel data={data.asistenciaPendiente} base="/admin" />
        <ListaEsperaPanel data={data.listaEspera} base="/admin" />
      </TwoColumns>
    </DashboardPage>
  );
}
