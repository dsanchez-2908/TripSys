import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { BarChart } from '@mui/x-charts/BarChart';
import { CalendarCheck, Hourglass, Percent, School } from 'lucide-react';
import { EmptyState, Section } from '../../components/Section';
import { StatCard } from '../../components/StatCard';
import { StateChip } from '../../components/StateChip';
import { cupoText, SIN_LIMITE } from '../../lib/cupo';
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
import {
  AsistenciaPendientePanel,
  BecasPendientesPanel,
  ConsultasPendientesPanel,
  ListaEsperaPanel,
} from './dashboard-panels';

function percent(value: number | null): string {
  return value === null ? '—' : `${value.toLocaleString('es-AR')} %`;
}

export function SupervisorDashboard() {
  const me = useMe();
  const data = useDashboard('SUPERVISOR');
  const theme = useTheme();

  const enEspera = data.listasEspera.reduce((total, item) => total + item.enEspera, 0);
  const conAsistencia = data.asistencia.filter((item) => item.porcentajeAsistencia !== null);
  const asistenciaPromedio =
    conAsistencia.length === 0
      ? null
      : Math.round(
          (conAsistencia.reduce((total, item) => total + (item.porcentajeAsistencia ?? 0), 0) /
            conAsistencia.length) *
            10,
        ) / 10;
  const limitadas = data.ocupacion.filter((item) => item.cupoMaximo !== null);
  const sinLimite = data.ocupacion.length - limitadas.length;
  const ocupados = limitadas.reduce((total, item) => total + item.ocupados, 0);
  const cupos = limitadas.reduce((total, item) => total + (item.cupoMaximo ?? 0), 0);
  // Sin límite no hay porcentaje: esas ediciones no entran al gráfico.
  const grafico = data.ocupacion.filter((item) => item.porcentaje !== null);
  const chartHeight = 56 + 44 * grafico.length;

  return (
    <DashboardPage>
      <DashboardGreeting nombre={me.nombre} />
      <StatGrid>
        <StatCard
          label="Ediciones activas"
          value={data.ocupacion.length}
          icon={School}
          caption={<DashLink to="/supervisor/ediciones">Ver ediciones</DashLink>}
        />
        <StatCard
          label="Ocupación general"
          value={cupos === 0 ? '—' : `${Math.round((ocupados / cupos) * 100)} %`}
          icon={Percent}
          caption={
            `${ocupados} lugares ocupados de ${cupos}` +
            (sinLimite > 0 ? ` (sin contar ${sinLimite} ${sinLimite === 1 ? 'edición' : 'ediciones'} sin límite)` : '')
          }
        />
        <StatCard
          label="En lista de espera"
          value={enEspera}
          icon={Hourglass}
          caption={<DashLink to="/supervisor/inscripciones">Ver inscripciones</DashLink>}
        />
        <StatCard
          label="Asistencia promedio"
          value={percent(asistenciaPromedio)}
          icon={CalendarCheck}
          caption={<DashLink to="/supervisor/asistencia">Ver asistencia</DashLink>}
        />
      </StatGrid>

      <Section title="Ocupación de ediciones" description="Porcentaje del cupo ocupado en cada edición activa.">
        {data.ocupacion.length === 0 ? (
          <EmptyState>No hay ediciones abiertas ni en curso.</EmptyState>
        ) : (
          <Stack spacing={1}>
            {grafico.length > 0 && (
              <Box sx={{ width: '100%', overflow: 'hidden' }}>
                <BarChart
                  layout="horizontal"
                  height={chartHeight}
                  hideLegend
                  dataset={grafico.map((item) => ({ edicion: item.edicion, porcentaje: item.porcentaje }))}
                  yAxis={[{ scaleType: 'band', dataKey: 'edicion', width: 150 }]}
                  xAxis={[{ min: 0, max: 100, valueFormatter: (value: number) => `${value}%` }]}
                  series={[
                    {
                      dataKey: 'porcentaje',
                      color: (theme.vars ?? theme).palette.primary.main,
                      valueFormatter: (value, context) => {
                        const row = grafico[context.dataIndex];
                        return `${value}% (${row.ocupados} de ${cupoText(row.cupoMaximo)})`;
                      },
                    },
                  ]}
                />
              </Box>
            )}
            {sinLimite > 0 && (
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                {`${SIN_LIMITE}: `}
                {data.ocupacion
                  .filter((item) => item.cupoMaximo === null)
                  .map((item) => `${item.edicion} (${item.ocupados} ocupados)`)
                  .join(' · ')}
              </Typography>
            )}
          </Stack>
        )}
      </Section>

      <TwoColumns>
        <ListSection
          title="Listas de espera"
          empty="No hay ediciones con lista de espera."
          isEmpty={data.listasEspera.length === 0}
          seeAll={{ to: '/supervisor/inscripciones' }}
        >
          {data.listasEspera.map((item) => (
            <ListRow
              key={item.edicionId}
              title={item.propuesta}
              subtitle={item.edicion}
              end={<StateChip tone="info" label={`${item.enEspera} en espera`} />}
            />
          ))}
        </ListSection>
        <ListSection
          title="Resumen de asistencia"
          empty="Todavía no hay asistencia registrada."
          isEmpty={data.asistencia.length === 0}
          seeAll={{ to: '/supervisor/asistencia' }}
        >
          {data.asistencia.map((item) => (
            <ListRow
              key={item.edicionId}
              title={item.propuesta}
              subtitle={`${item.edicion} · ${item.clasesDictadas} clases dictadas · ${item.faltas} faltas`}
              end={
                <StateChip
                  tone={
                    item.porcentajeAsistencia === null
                      ? 'neutral'
                      : item.porcentajeAsistencia >= 75
                        ? 'success'
                        : 'warning'
                  }
                  label={percent(item.porcentajeAsistencia)}
                />
              }
            />
          ))}
        </ListSection>
      </TwoColumns>

      <TwoColumns>
        <BecasPendientesPanel data={data.becasPendientes} base="/supervisor" />
        <ConsultasPendientesPanel data={data.consultasPendientes} base="/supervisor" />
      </TwoColumns>
      <TwoColumns>
        <AsistenciaPendientePanel data={data.asistenciaPendiente} base="/supervisor" />
        <ListaEsperaPanel data={data.listaEspera} base="/supervisor" />
      </TwoColumns>
    </DashboardPage>
  );
}
