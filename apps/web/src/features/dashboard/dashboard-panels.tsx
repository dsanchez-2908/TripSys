import type {
  AsistenciaPendienteResumen,
  BecasPendientes,
  ConsultasPendientes,
  ListaEsperaResumen,
} from '../../api/dashboard';
import { StateChip } from '../../components/StateChip';
import { formatDate } from '../../lib/format';
import { ListRow, ListSection } from './dashboard-parts';

/** Portal donde se publican las pantallas de detalle (Administración y Supervisión comparten paneles). */
type Base = '/admin' | '/supervisor';

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Clases dictadas sin asistencia cargada, por profesor (top del API; el detalle va en el control de asistencia). */
export function AsistenciaPendientePanel({
  data,
  base,
}: {
  data: AsistenciaPendienteResumen;
  base: Base;
}) {
  return (
    <ListSection
      title="Asistencia sin cargar"
      empty="No hay asistencia pendiente de carga."
      isEmpty={data.totalClases === 0}
      seeAll={{ to: `${base}/asistencia-pendiente`, label: 'Ver control' }}
    >
      <ListRow
        title={plural(data.totalClases, 'clase sin cargar', 'clases sin cargar')}
        subtitle={`${plural(data.totalProfesores, 'profesor con pendientes', 'profesores con pendientes')}`}
      />
      {data.profesores.map((profesor) => (
        <ListRow
          key={profesor.profesorId}
          title={profesor.profesor}
          subtitle={`Pendiente desde ${formatDate(profesor.desde)}`}
          end={
            <StateChip
              tone="warning"
              label={plural(profesor.pendientes, 'fecha', 'fechas')}
            />
          }
        />
      ))}
    </ListSection>
  );
}

/** Solicitudes de beca esperando evaluación (total y las últimas). */
export function BecasPendientesPanel({ data, base }: { data: BecasPendientes; base: Base }) {
  return (
    <ListSection
      title={`Solicitudes de beca por evaluar${data.total > 0 ? ` (${data.total})` : ''}`}
      empty="No hay solicitudes de beca pendientes."
      isEmpty={data.total === 0}
      seeAll={{ to: `${base}/becas`, label: 'Evaluar' }}
    >
      {data.ultimas.map((solicitud) => (
        <ListRow
          key={solicitud.id}
          title={solicitud.alumno}
          subtitle={`${solicitud.propuesta} · ${solicitud.edicion} · ${formatDate(solicitud.createdAt)}`}
          end={<StateChip tone="warning" label="Pendiente" pulse />}
        />
      ))}
    </ListSection>
  );
}

/** Consultas de alumnos por responder (total y las últimas). */
export function ConsultasPendientesPanel({ data, base }: { data: ConsultasPendientes; base: Base }) {
  return (
    <ListSection
      title={`Consultas por responder${data.total > 0 ? ` (${data.total})` : ''}`}
      empty="No hay consultas pendientes de respuesta."
      isEmpty={data.total === 0}
      seeAll={{ to: `${base}/consultas`, label: 'Responder' }}
    >
      {data.ultimas.map((consulta) => (
        <ListRow
          key={consulta.id}
          title={consulta.alumno}
          subtitle={`${consulta.propuesta} · ${consulta.edicion} · ${formatDate(consulta.createdAt)}`}
          end={<StateChip tone="warning" label="Pendiente" pulse />}
        />
      ))}
    </ListSection>
  );
}

/** Alumnos en lista de espera y las propuestas con más espera (sirve para decidir abrir otra edición). */
export function ListaEsperaPanel({ data, base }: { data: ListaEsperaResumen; base: Base }) {
  return (
    <ListSection
      title={`Lista de espera${data.totalAlumnos > 0 ? ` (${plural(data.totalAlumnos, 'alumno', 'alumnos')})` : ''}`}
      empty="No hay alumnos en lista de espera."
      isEmpty={data.totalAlumnos === 0}
      seeAll={{ to: `${base}/lista-espera` }}
    >
      {data.propuestas.map((propuesta) => (
        <ListRow
          key={propuesta.propuestaId}
          title={propuesta.propuesta}
          subtitle={plural(propuesta.ediciones.length, 'edición con espera', 'ediciones con espera')}
          end={<StateChip tone="info" label={`${propuesta.totalEnEspera} en espera`} />}
        />
      ))}
    </ListSection>
  );
}
