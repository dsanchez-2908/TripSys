import { CalendarClock, CalendarDays, Presentation } from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { ClaseItem, ClaseList } from '../portal-profesor/ClaseItem';
import { edicionBadge } from '../portal-profesor/edicion-estado';
import { useMe } from '../session/session.queries';
import {
  DashLink,
  DashboardGreeting,
  DashboardPage,
  ListRow,
  ListSection,
  StatGrid,
  TwoColumns,
} from './dashboard-parts';
import { useDashboard } from './dashboard.queries';
import { Section, EmptyState } from '../../components/Section';

export function ProfesorDashboard() {
  const me = useMe();
  const data = useDashboard('PROFESOR');
  const proximas = data.proximasClases.filter((clase) => !data.clasesDeHoy.some((hoy) => hoy.claseId === clase.claseId));

  return (
    <DashboardPage>
      <DashboardGreeting nombre={me.nombre} />
      <StatGrid>
        <StatCard
          label="Mis ediciones"
          value={data.misEdiciones.length}
          icon={Presentation}
          caption={<DashLink to="/profesor/ediciones">Ver ediciones</DashLink>}
        />
        <StatCard
          label="Clases de hoy"
          value={data.clasesDeHoy.length}
          icon={CalendarDays}
          caption={data.clasesDeHoy.length > 0 ? 'Tomá asistencia desde acá abajo' : 'Hoy no tenés clases'}
        />
        <StatCard
          label="Próximas clases"
          value={data.proximasClases.length}
          icon={CalendarClock}
          caption={<DashLink to="/profesor/clases">Ver todas</DashLink>}
        />
      </StatGrid>

      <Section title="Clases de hoy" flush>
        {data.clasesDeHoy.length === 0 ? (
          <EmptyState>No tenés clases hoy.</EmptyState>
        ) : (
          <ClaseList>
            {data.clasesDeHoy.map((clase) => (
              <ClaseItem key={clase.claseId} clase={clase} />
            ))}
          </ClaseList>
        )}
      </Section>

      <TwoColumns>
        <Section title="Próximas clases" action={<DashLink to="/profesor/clases">Ver todas</DashLink>} flush>
          {proximas.length === 0 ? (
            <EmptyState>No tenés más clases pendientes de tomar asistencia.</EmptyState>
          ) : (
            <ClaseList>
              {proximas.slice(0, 5).map((clase) => (
                <ClaseItem key={clase.claseId} clase={clase} />
              ))}
            </ClaseList>
          )}
        </Section>
        <ListSection
          title="Mis ediciones"
          empty="Todavía no tenés ediciones asignadas."
          isEmpty={data.misEdiciones.length === 0}
          seeAll={{ to: '/profesor/ediciones' }}
        >
          {data.misEdiciones.map((edicion) => (
            <ListRow
              key={edicion.edicionId}
              title={edicion.propuesta}
              subtitle={`${edicion.edicion} · ${edicion.proximaClase ? `próxima clase ${formatDate(edicion.proximaClase)}` : 'sin clases próximas'}`}
              end={<StateChip {...edicionBadge(edicion.estado)} />}
            />
          ))}
        </ListSection>
      </TwoColumns>
    </DashboardPage>
  );
}
