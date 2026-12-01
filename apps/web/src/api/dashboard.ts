import { apiFetch } from './http';
import type { Cuota, Inscripcion, Pago } from './portal-alumno';
import type { ClaseContext, ProfesorEdicion, ProximaClase } from './portal-profesor';
import type { ProfesorPendiente } from './asistencia';
import type { SolicitudBeca } from './becas';
import type { Consulta } from './consultas';
import type { ListaEsperaPropuesta } from './lista-espera';

export type EdicionResumen = {
  id: number;
  propuestaId: number;
  propuesta: string;
  propuestaCodigo: string;
  nombre: string;
  inicio: string;
  fin: string;
  modalidad: string;
  /** `null` = sin límite. */
  cupoMaximo: number | null;
  estado: string;
  ocupados: number;
  disponibles: number | null;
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

/** Top 8 de profesores; el detalle completo sale de `/asistencia/pendientes`. */
export type AsistenciaPendienteResumen = {
  totalClases: number;
  totalProfesores: number;
  profesores: ProfesorPendiente[];
};

export type BecasPendientes = { total: number; ultimas: SolicitudBeca[] };

export type ConsultasPendientes = { total: number; ultimas: Consulta[] };

export type ListaEsperaResumen = { totalAlumnos: number; propuestas: ListaEsperaPropuesta[] };

/** Estructuralmente igual a `ClaseAlumno` del portal del alumno (sin link del profesor). */
export type ProximaClaseAlumno = {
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
  esVirtual: boolean;
  linkAlumnos: string | null;
};

export type DashboardAdmin = {
  role: 'ADMINISTRADOR';
  alumnosActivos: number;
  inscripcionesRecientes: Inscripcion[];
  pagosPendientesValidar: PagosPendientes;
  edicionesConCupo: EdicionResumen[];
  edicionesConCupoTotal: number;
  asistenciaPendiente: AsistenciaPendienteResumen;
  becasPendientes: BecasPendientes;
  consultasPendientes: ConsultasPendientes;
  listaEspera: ListaEsperaResumen;
};

export type DashboardSupervisor = {
  role: 'SUPERVISOR';
  ocupacion: {
    edicionId: number;
    edicion: string;
    propuesta: string;
    /** `null` = sin límite (sin porcentaje). */
    cupoMaximo: number | null;
    ocupados: number;
    porcentaje: number | null;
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
  asistenciaPendiente: AsistenciaPendienteResumen;
  becasPendientes: BecasPendientes;
  consultasPendientes: ConsultasPendientes;
  listaEspera: ListaEsperaResumen;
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
  proximasClases: ProximaClaseAlumno[];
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
