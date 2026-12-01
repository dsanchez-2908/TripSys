import type { Role } from '../../api/me';

/** Solo Administración da de alta, edita el legajo, carga novedades y restablece claves. */
export const canEditAlumnos = (role: Role): boolean => role === 'ADMINISTRADOR';

/** Exportar el listado a Excel: Administración y Supervisión (Contaduría no). */
export const canExportAlumnos = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

/** Perfil, trayectoria, asistencias y novedades los ven Administración y Supervisión (no Contaduría). */
export const canSeeAcademicLegajo = (role: Role): boolean =>
  role === 'ADMINISTRADOR' || role === 'SUPERVISOR';

export type LegajoTab =
  | 'personal'
  | 'contacto'
  | 'perfil'
  | 'academico'
  | 'pagos'
  | 'asistencias'
  | 'novedades';

/** Pestañas del legajo que ve cada rol. */
export function visibleLegajoTabs(role: Role): LegajoTab[] {
  const academic = canSeeAcademicLegajo(role);
  return [
    'personal',
    'contacto',
    ...(academic ? (['perfil', 'academico'] as const) : []),
    'pagos',
    ...(academic ? (['asistencias', 'novedades'] as const) : []),
  ];
}
