import type { LinkProps } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '../../api/me';
import { BACKOFFICE_NAV } from './nav-backoffice';
import { DASHBOARD_NAV } from './nav-dashboards';
import { PORTALS_NAV } from './nav-portals';

/*
 * ÚNICO lugar donde se declara el menú lateral. Para sumar una pantalla:
 *   1. Crear la ruta en `src/routes/_app/<rol>/...` (ver AGENTS.md).
 *   2. Agregar una entrada en nav-backoffice.ts (gestión) o nav-portals.ts (profesor/alumno);
 *      los dashboards viven en nav-dashboards.ts.
 * El orden del array es el orden del menú; `roles` define quién lo ve (un ítem puede
 * compartirse entre varios roles). `section` opcional agrupa con un rótulo en el sidebar.
 */

export type NavItem = {
  to: LinkProps['to'];
  label: string;
  icon: LucideIcon;
  /** Roles que ven el ítem. */
  roles: Role[];
  /** Marcar activo solo con coincidencia exacta (la raíz de un portal contiene a sus subrutas). */
  exact?: boolean;
  /** Rótulo de grupo: se muestra cuando cambia respecto del ítem anterior. */
  section?: string;
  /** Contador de pendientes junto al ítem (lo resuelve `NavBadge`). */
  badge?: NavBadgeKind;
};

export type NavBadgeKind = 'solicitudes-acceso' | 'becas' | 'consultas';

export const NAV_ITEMS: NavItem[] = [...DASHBOARD_NAV, ...BACKOFFICE_NAV, ...PORTALS_NAV];

export function visibleNavItems(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}
