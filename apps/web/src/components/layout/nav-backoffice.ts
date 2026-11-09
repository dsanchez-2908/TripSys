import {
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  Presentation,
  Receipt,
  Settings,
  TriangleAlert,
  Users,
  Wallet,
} from 'lucide-react';
import type { NavItem } from './navigation';

/*
 * Menú del back-office (ADMINISTRADOR, SUPERVISOR y CONTADURIA). Cada rol tiene su bloque: la misma
 * pantalla se publica bajo el portal de cada rol (`/admin/...`, `/supervisor/...`, `/contaduria/...`).
 * Para sumar un ítem, agregarlo al bloque del rol con su `section` ('Gestión', 'Finanzas', 'Sistema').
 */
export const BACKOFFICE_NAV: NavItem[] = [
  // ADMINISTRADOR
  { to: '/admin/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/profesores', label: 'Profesores', icon: Presentation, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/propuestas', label: 'Propuestas', icon: BookOpen, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/asistencia', label: 'Asistencia', icon: ClipboardCheck, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/pagos', label: 'Pagos', icon: Wallet, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/facturas', label: 'Facturas', icon: Receipt, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/cuotas-vencidas', label: 'Cuotas vencidas', icon: TriangleAlert, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users, roles: ['ADMINISTRADOR'], section: 'Sistema' },
  { to: '/admin/configuracion', label: 'Configuración', icon: Settings, roles: ['ADMINISTRADOR'], section: 'Sistema' },

  // SUPERVISOR (solo lectura)
  { to: '/supervisor/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/profesores', label: 'Profesores', icon: Presentation, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/propuestas', label: 'Propuestas', icon: BookOpen, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/asistencia', label: 'Asistencia', icon: ClipboardCheck, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/pagos', label: 'Pagos', icon: Wallet, roles: ['SUPERVISOR'], section: 'Finanzas' },

  // CONTADURIA
  { to: '/contaduria/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/pagos', label: 'Pagos', icon: Wallet, roles: ['CONTADURIA'], section: 'Finanzas' },
  { to: '/contaduria/facturas', label: 'Facturas', icon: Receipt, roles: ['CONTADURIA'], section: 'Finanzas' },
  { to: '/contaduria/cuotas-vencidas', label: 'Cuotas vencidas', icon: TriangleAlert, roles: ['CONTADURIA'], section: 'Finanzas' },
];
