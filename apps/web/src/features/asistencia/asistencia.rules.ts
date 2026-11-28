import type { Role } from '../../api/me';
import type { EstadoAsistencia } from '../../api/portal-profesor';

export function isAusente(estado: EstadoAsistencia): boolean {
  return estado.cuentaFalta || /ausen/i.test(estado.nombre);
}

/** Estado «Presente» del catálogo (el que usa «Marcar todos presentes»). */
export function presenteEstado(estados: EstadoAsistencia[]): EstadoAsistencia | undefined {
  return (
    estados.find((estado) => !estado.cuentaFalta && /presente/i.test(estado.nombre)) ??
    estados.find((estado) => !isAusente(estado) && !/tarde/i.test(estado.nombre))
  );
}

type RoleBase = '/admin' | '/supervisor';

/** Ruta de la clase en el portal del rol (Administración y Supervisión corrigen asistencia). */
export function claseAsistenciaTo(role: Role): '/admin/clases/$id/asistencia' {
  const base: RoleBase = role === 'SUPERVISOR' ? '/supervisor' : '/admin';
  return `${base}/clases/$id/asistencia` as '/admin/clases/$id/asistencia';
}

/** Control de carga de asistencia por profesor. */
export function asistenciaPendienteTo(role: Role): '/admin/asistencia-pendiente' {
  const base: RoleBase = role === 'SUPERVISOR' ? '/supervisor' : '/admin';
  return `${base}/asistencia-pendiente` as '/admin/asistencia-pendiente';
}
