import { apiFetch } from './http';
import type { Cuota, Inscripcion, Pago } from './portal-alumno';
import type { ClaseContext, ProfesorEdicion, ProximaClase } from './portal-profesor';

export type EdicionResumen = {
  id: number;
  propuestaId: number;
  propuesta: string;
  propuestaCodigo: string;
  nombre: string;
  inicio: string;
  fin: string;
  modalidad: string;
  cupoMaximo: number;
  estado: string;
  ocupados: number;
  disponibles: number;
  enEspera: number;
};

export type SolicitudFacturaResumen = {
  id: number;
  pagoId: number;
  razonSocial: string;
  tipoDocumento: string;
  numeroDocumento: string;
  alumno: string;
  propuesta: string;
  edicion: string;
  importe: number;
  fechaPago: string;
  createdAt: string;
};

export type CuotaVencida = {
  id: number;
  inscripcionId: number;
  numero: number;
  concepto: string;
  importe: number;
  vencimiento: string;
  alumno: string;
  dni: string;
  edicion: string;
  propuesta: string;
  condicion: string;
};

type PagosPendientes = { total: number; ultimos: Pago[] };

export type DashboardAdmin = {
  role: 'ADMINISTRADOR';
  alumnosActivos: number;
  inscripcionesRecientes: Inscripcion[];
  pagosPendientesValidar: PagosPendientes;
  edicionesConCupo: EdicionResumen[];
  edicionesConCupoTotal: number;
};

export type DashboardSupervisor = {
  role: 'SUPERVISOR';
  ocupacion: {
    edicionId: number;
    edicion: string;
    propuesta: string;
    cupoMaximo: number;
    ocupados: number;
    porcentaje: number;
  }[];
  listasEspera: { edicionId: number; edicion: string; propuesta: string; enEspera: number }[];
  asistencia: {
    edicionId: number;
    edicion: string;
    propuesta: string;
    clasesDictadas: number;
    alumnos: number;
    faltas: number;
    porcentajeAsistencia: number | null;
  }[];
};

export type DashboardContaduria = {
  role: 'CONTADURIA';
  pagosPendientesValidar: PagosPendientes;
  facturasPendientes: { total: number; ultimas: SolicitudFacturaResumen[] };
  cuotasVencidas: { total: number; ultimas: CuotaVencida[] };
};

export type DashboardProfesor = {
  role: 'PROFESOR';
  misEdiciones: ProfesorEdicion[];
  proximasClases: ProximaClase[];
  clasesDeHoy: ClaseContext[];
};

export type DashboardAlumno = {
  role: 'ALUMNO';
  misPropuestas: Inscripcion[];
  pagosPendientes: (Cuota & { propuesta: string; edicion: string })[];
  proximasClases: {
    id: number;
    edicionId: number;
    edicion: string;
    propuesta: string;
    numero: number;
    fecha: string;
    horaInicio: string;
    horaFin: string;
    tema: string | null;
    lugar: string | null;
    profesor: string;
    componente: string | null;
  }[];
  faltas: number;
  perfilCompleto: boolean;
};

export type Dashboard =
  | DashboardAdmin
  | DashboardSupervisor
  | DashboardContaduria
  | DashboardProfesor
  | DashboardAlumno;

export const getDashboard = () => apiFetch<Dashboard>('/dashboard');
