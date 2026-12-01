import {
  BadgePercent,
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  ClipboardList,
  ClipboardX,
  FileSearch,
  GraduationCap,
  Hourglass,
  LifeBuoy,
  MessageCircleQuestion,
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
 * `badge` muestra el contador de pendientes (solicitudes de acceso, solicitudes de beca, consultas).
 */
export const BACKOFFICE_NAV: NavItem[] = [
  // ADMINISTRADOR
  { to: '/admin/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/profesores', label: 'Profesores', icon: Presentation, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/propuestas', label: 'Propuestas', icon: BookOpen, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/lista-espera', label: 'Lista de espera', icon: Hourglass, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/becas', label: 'Solicitudes de beca', icon: BadgePercent, roles: ['ADMINISTRADOR'], section: 'Gestión', badge: 'becas' },
  { to: '/admin/consultas', label: 'Consultas', icon: MessageCircleQuestion, roles: ['ADMINISTRADOR'], section: 'Gestión', badge: 'consultas' },
  { to: '/admin/asistencia', label: 'Asistencia', icon: ClipboardCheck, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/asistencia-pendiente', label: 'Control de asistencia', icon: ClipboardX, roles: ['ADMINISTRADOR'], section: 'Gestión' },
  { to: '/admin/pagos', label: 'Pagos', icon: Wallet, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/consulta-pagos', label: 'Consulta de pagos', icon: FileSearch, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/facturas', label: 'Facturas', icon: Receipt, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/cuotas-vencidas', label: 'Cuotas vencidas', icon: TriangleAlert, roles: ['ADMINISTRADOR'], section: 'Finanzas' },
  { to: '/admin/usuarios', label: 'Usuarios', icon: Users, roles: ['ADMINISTRADOR'], section: 'Sistema' },
  { to: '/admin/solicitudes-acceso', label: 'Solicitudes de acceso', icon: LifeBuoy, roles: ['ADMINISTRADOR'], section: 'Sistema', badge: 'solicitudes-acceso' },
  { to: '/admin/configuracion', label: 'Configuración', icon: Settings, roles: ['ADMINISTRADOR'], section: 'Sistema' },

  // SUPERVISOR (solo lectura, salvo evaluar becas y corregir asistencia)
  { to: '/supervisor/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/profesores', label: 'Profesores', icon: Presentation, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/propuestas', label: 'Propuestas', icon: BookOpen, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/lista-espera', label: 'Lista de espera', icon: Hourglass, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/becas', label: 'Solicitudes de beca', icon: BadgePercent, roles: ['SUPERVISOR'], section: 'Gestión', badge: 'becas' },
  { to: '/supervisor/consultas', label: 'Consultas', icon: MessageCircleQuestion, roles: ['SUPERVISOR'], section: 'Gestión', badge: 'consultas' },
  { to: '/supervisor/asistencia', label: 'Asistencia', icon: ClipboardCheck, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/asistencia-pendiente', label: 'Control de asistencia', icon: ClipboardX, roles: ['SUPERVISOR'], section: 'Gestión' },
  { to: '/supervisor/pagos', label: 'Pagos', icon: Wallet, roles: ['SUPERVISOR'], section: 'Finanzas' },
  { to: '/supervisor/consulta-pagos', label: 'Consulta de pagos', icon: FileSearch, roles: ['SUPERVISOR'], section: 'Finanzas' },
  { to: '/supervisor/facturas', label: 'Facturas', icon: Receipt, roles: ['SUPERVISOR'], section: 'Finanzas' },

  // CONTADURIA
  { to: '/contaduria/alumnos', label: 'Alumnos', icon: GraduationCap, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/ediciones', label: 'Ediciones', icon: CalendarRange, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/inscripciones', label: 'Inscripciones', icon: ClipboardList, roles: ['CONTADURIA'], section: 'Gestión' },
  { to: '/contaduria/pagos', label: 'Pagos', icon: Wallet, roles: ['CONTADURIA'], section: 'Finanzas' },
  { to: '/contaduria/consulta-pagos', label: 'Consulta de pagos', icon: FileSearch, roles: ['CONTADURIA'], section: 'Finanzas' },
  { to: '/contaduria/facturas', label: 'Facturas', icon: Receipt, roles: ['CONTADURIA'], section: 'Finanzas' },
  { to: '/contaduria/cuotas-vencidas', label: 'Cuotas vencidas', icon: TriangleAlert, roles: ['CONTADURIA'], section: 'Finanzas' },
];
