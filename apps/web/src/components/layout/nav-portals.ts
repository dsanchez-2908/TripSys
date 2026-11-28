import {
  BookOpenCheck,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  GraduationCap,
  Presentation,
  UserRound,
  Wallet,
} from 'lucide-react';
import type { NavItem } from './navigation';

/* Menú de los portales de Profesor y de Alumno (el Dashboard de cada rol vive en nav-dashboards.ts). */
export const PORTALS_NAV: NavItem[] = [
  { to: '/profesor/ediciones', label: 'Mis ediciones', icon: Presentation, roles: ['PROFESOR'] },
  { to: '/profesor/clases', label: 'Próximas clases', icon: CalendarClock, roles: ['PROFESOR'] },

  { to: '/alumno/legajo', label: 'Mi legajo', icon: UserRound, roles: ['ALUMNO'] },
  { to: '/alumno/propuestas', label: 'Propuestas', icon: GraduationCap, roles: ['ALUMNO'] },
  { to: '/alumno/mis-propuestas', label: 'Mis propuestas', icon: BookOpenCheck, roles: ['ALUMNO'] },
  { to: '/alumno/mis-clases', label: 'Mis clases', icon: CalendarDays, roles: ['ALUMNO'] },
  { to: '/alumno/pagos', label: 'Mis pagos', icon: Wallet, roles: ['ALUMNO'] },
  { to: '/alumno/asistencias', label: 'Mis asistencias', icon: CalendarCheck, roles: ['ALUMNO'] },
];
