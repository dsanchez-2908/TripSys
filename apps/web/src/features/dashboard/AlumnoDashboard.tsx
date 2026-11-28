import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { CalendarClock, CalendarX2, GraduationCap, Wallet } from 'lucide-react';
import { EmptyState, Section } from '../../components/Section';
import { LinkButton } from '../../components/LinkButton';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { formatHours, formatWeekdayDate } from '../../lib/schedule';
import { BecaChip } from '../portal-alumno/BecaEstado';
import { ImporteConBeca } from '../portal-alumno/ImporteConBeca';
import { cuotaBadge, INSCRIPCION_BADGES } from '../portal-alumno/portal-alumno.rules';
import { UnirmeButton } from '../portal-alumno/UnirmeButton';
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

export function AlumnoDashboard() {
  const me = useMe();
  const data = useDashboard('ALUMNO');
  const vencidas = data.pagosPendientes.filter((cuota) => cuota.condicion === 'VENCIDA').length;

  return (
    <DashboardPage>
      <DashboardGreeting nombre={me.nombre} />
      {!data.perfilCompleto && (
        <Alert
          severity="warning"
          action={
            <LinkButton
              to="/alumno/legajo"
              search={{ tab: 'perfil' }}
              color="inherit"
              size="small"
              sx={{ whiteSpace: 'nowrap' }}
            >
              Completar perfil
            </LinkButton>
          }
        >
          <AlertTitle>Completá tu perfil para poder inscribirte</AlertTitle>
          Cargá tu perfil académico y laboral una sola vez: lo reutilizamos en cada inscripción.
        </Alert>
      )}
      <StatGrid>
        <StatCard
          label="Mis propuestas"
          value={data.misPropuestas.length}
          icon={GraduationCap}
          caption={<DashLink to="/alumno/mis-propuestas">Ver mis propuestas</DashLink>}
        />
        <StatCard
          label="Cuotas pendientes"
          value={data.pagosPendientes.length}
          icon={Wallet}
          caption={
            vencidas > 0 ? (
              `${vencidas} ${vencidas === 1 ? 'vencida' : 'vencidas'}`
            ) : (
              <DashLink to="/alumno/pagos">Ir a mis pagos</DashLink>
            )
          }
        />
        <StatCard
          label="Próximas clases"
          value={data.proximasClases.length}
          icon={CalendarClock}
          caption={<DashLink to="/alumno/mis-clases">Ver mis clases</DashLink>}
        />
        <StatCard
          label="Faltas"
          value={data.faltas}
          icon={CalendarX2}
          caption={<DashLink to="/alumno/asistencias">Ver mis asistencias</DashLink>}
        />
      </StatGrid>

      <TwoColumns>
        <ListSection
          title="Mis propuestas"
          empty="Todavía no te inscribiste en ninguna propuesta."
          isEmpty={data.misPropuestas.length === 0}
          seeAll={{ to: '/alumno/mis-propuestas', label: 'Ver detalle' }}
        >
          {data.misPropuestas.map((inscripcion) => (
            <ListRow
              key={inscripcion.id}
              title={inscripcion.propuesta}
              subtitle={`${inscripcion.edicion} · ${formatDate(inscripcion.edicionInicio)} al ${formatDate(inscripcion.edicionFin)}`}
              end={
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                  <BecaChip inscripcion={inscripcion} />
                  <StateChip {...INSCRIPCION_BADGES[inscripcion.estado]} />
                </Stack>
              }
            />
          ))}
        </ListSection>

        <ListSection
          title="Pagos pendientes"
          empty="No tenés cuotas pendientes."
          isEmpty={data.pagosPendientes.length === 0}
          seeAll={{ to: '/alumno/pagos', label: 'Informar pago' }}
        >
          {data.pagosPendientes.map((cuota) => (
            <ListRow
              key={cuota.id}
              title={`${cuota.propuesta} · ${cuota.concepto}`}
              subtitle={`Vence ${formatDate(cuota.vencimiento)}`}
              end={
                <>
                  <ImporteConBeca
                    importe={cuota.importe}
                    importeOriginal={cuota.importeOriginal}
                    align="end"
                  />
                  <br />
                  <StateChip {...cuotaBadge(cuota)} />
                </>
              }
            />
          ))}
        </ListSection>
      </TwoColumns>

      <Section
        title="Próximas clases"
        action={<DashLink to="/alumno/mis-clases">Ver mis clases</DashLink>}
        flush
      >
        {data.proximasClases.length === 0 ? (
          <EmptyState>No hay clases próximas en tus cursadas habilitadas.</EmptyState>
        ) : (
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
            {data.proximasClases.map((clase) => (
              <ListRow
                key={clase.id}
                title={`${formatWeekdayDate(clase.fecha)} · ${formatHours(clase.horaInicio, clase.horaFin)}`}
                subtitle={`${clase.propuesta} · Clase ${clase.numero}${clase.tema ? ` · ${clase.tema}` : ''} · ${clase.profesor}${clase.lugar ? ` · ${clase.lugar}` : ''}${clase.esVirtual ? ' · Virtual' : ''}`}
                end={<UnirmeButton clase={clase} />}
              />
            ))}
          </Stack>
        )}
      </Section>
    </DashboardPage>
  );
}
