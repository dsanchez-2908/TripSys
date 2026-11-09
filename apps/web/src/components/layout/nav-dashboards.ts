import { LayoutDashboard } from 'lucide-react';
import type { NavItem } from './navigation';

/* Dashboard de cada rol: primer ítem del menú. */
export const DASHBOARD_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMINISTRADOR'], exact: true },
  { to: '/supervisor', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPERVISOR'], exact: true },
  { to: '/contaduria', label: 'Dashboard', icon: LayoutDashboard, roles: ['CONTADURIA'], exact: true },
  { to: '/profesor', label: 'Dashboard', icon: LayoutDashboard, roles: ['PROFESOR'], exact: true },
  { to: '/alumno', label: 'Dashboard', icon: LayoutDashboard, roles: ['ALUMNO'], exact: true },
];
