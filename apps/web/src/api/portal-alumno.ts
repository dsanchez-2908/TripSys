import { apiFetch } from './http';
import type { Me } from './me';

export type RegisterInput = {
  username: string;
  password: string;
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
};

/** Auto-registro público: crea el usuario y deja la sesión iniciada (cookie). */
export function registerStudent(input: RegisterInput): Promise<Me> {
  return apiFetch<Me>('/auth/register', { method: 'POST', body: input, handleSession: false });
}

/* ---------- Legajo ---------- */

export type Legajo = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  dni: string;
  nacimiento: string | null;
  nacionalidad: string | null;
  genero: string | null;
  tieneFoto: boolean;
  email: string | null;
  telefono: string | null;
  domicilio: string | null;
  localidad: string | null;
  provincia: string | null;
  pais: string | null;
  perfilCompleto: boolean;
  estado: 'ACTIVO' | 'INACTIVO';
  createdAt: string;
};

export type LegajoPatch = Partial<
  Pick<
    Legajo,
    | 'nacimiento'
    | 'nacionalidad'
    | 'genero'
    | 'email'
    | 'telefono'
    | 'domicilio'
    | 'localidad'
    | 'provincia'
    | 'pais'
  >
>;

export type Perfil = {
  institucion: string | null;
  carrera: string | null;
  estadoAvance: string | null;
  estudiosPrevios: string | null;
  experienciaLaboral: string | null;
  intereses: string | null;
  otrosDatos: string | null;
  completadoAt: string | null;
};

export type PerfilInput = Omit<Perfil, 'completadoAt'>;

export const getLegajo = () => apiFetch<Legajo>('/mi-legajo');

export const updateLegajo = (input: LegajoPatch) =>
  apiFetch<Legajo>('/mi-legajo', { method: 'PATCH', body: input });

export const getPerfil = () => apiFetch<Perfil>('/mi-legajo/perfil');

export const savePerfil = (input: PerfilInput) =>
  apiFetch<Perfil>('/mi-legajo/perfil', { method: 'PUT', body: input });

export function uploadFoto(file: File): Promise<Legajo> {
  const body = new FormData();
  body.append('file', file);
  return apiFetch<Legajo>('/mi-legajo/foto', { method: 'POST', body });
}

export const FOTO_URL = '/api/mi-legajo/foto';

/* ---------- Propuestas disponibles e inscripciones ---------- */

export type ModoInscripcion = 'CERRADA' | 'FLEXIBLE';
/** El alumno no ve cantidades: solo si hay lugar o no. */
export type Cupo = 'DISPONIBLE' | 'SIN_CUPO';
export type AccionDisponible = 'INSCRIBIRME' | 'LISTA_ESPERA' | 'SIN_CUPO' | 'YA_INSCRIPTO';

export type InscripcionEstado =
  | 'PENDIENTE_PAGO'
  | 'CONFIRMADA'
  | 'LISTA_ESPERA'
  | 'FINALIZADA'
  | 'INCOMPLETA'
  | 'CANCELADA';

export type ArancelResumen = {
  tipo: string;
  nombre: string;
  importeMatricula: number;
  importeUnico: number;
  cantidadCuotas: number;
  importeCuota: number;
};

export type ConsultasModo = 'DESHABILITADAS' | 'PUBLICAS' | 'PRIVADAS';

export type PropuestaDisponible = {
  consultas: ConsultasModo;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  codigo: string;
  propuesta: string;
  descripcion: string | null;
  tipo: string;
  duracion: string;
  modalidad: string;
  modoInscripcion: ModoInscripcion;
  inicio: string;
  fin: string;
  inscripcionHasta: string;
  cupo: Cupo;
  listaEspera: boolean;
  requisitos: string | null;
  requisitosBeca: string | null;
  arancel: ArancelResumen | null;
  miInscripcion: { id: number; estado: InscripcionEstado } | null;
  accion: AccionDisponible;
};

export type Oferta = {
  id: number;
  edicionId: number;
  componenteId: number;
  componente: string;
  obligatorio: boolean;
  inicio: string | null;
  fin: string | null;
  listaEspera: boolean;
  requisitos: string | null;
  activo: boolean;
  cupo: Cupo;
};

/** Clase del cronograma de una propuesta: sin links (solo `esVirtual`). */
export type Clase = {
  id: number;
  edicionId: number;
  ofertaId: number | null;
  componente: string | null;
  profesorId: number;
  profesor: string;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  lugar: string | null;
  esVirtual: boolean;
};

/** Próxima clase del alumno: trae el link para unirse cuando es virtual. */
export type ClaseAlumno = Clase & {
  linkAlumnos: string | null;
  edicion: string;
  propuesta: string;
};

export type DetallePropuesta = PropuestaDisponible & { componentes: Oferta[]; clases: Clase[] };

export type CuotaCondicion = 'PAGADA' | 'AL_DIA' | 'EN_GRACIA' | 'VENCIDA' | 'ANULADA';

export type Cuota = {
  id: number;
  inscripcionId: number;
  numero: number;
  concepto: string;
  importe: number;
  /** Importe antes de la beca; null si no hubo descuento. */
  importeOriginal: number | null;
  vencimiento: string;
  estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA';
  condicion: CuotaCondicion;
};

export type ComponenteEstado = 'CONFIRMADA' | 'LISTA_ESPERA' | 'APROBADA' | 'INCOMPLETA' | 'CANCELADA';

export type SeleccionComponente = {
  id: number;
  inscripcionId: number;
  ofertaId: number;
  componenteId: number;
  componente: string;
  estado: ComponenteEstado;
  ordenEspera: number | null;
};

export type BecaEstado = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA';
export type BecaAplicaA = 'TODO' | 'MATRICULA' | 'CUOTAS';

/** `motivo`: motivo del rechazo, u observación si fue aprobada. */
export type SolicitudBecaResumen = {
  id: number;
  estado: BecaEstado;
  porcentaje: number | null;
  monto: number | null;
  aplicaA: BecaAplicaA | null;
  motivo: string | null;
};

export type Inscripcion = {
  id: number;
  alumnoId: number;
  alumno: string;
  alumnoDni: string;
  edicionId: number;
  edicion: string;
  edicionInicio: string;
  edicionFin: string;
  propuestaId: number;
  propuesta: string;
  tipo: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  estado: InscripcionEstado;
  ordenEspera: number | null;
  inscripcionAt: string;
  reservaVence: string | null;
  cursadaHabilitada: boolean;
  confirmacionAt: string | null;
  cierreAt: string | null;
  motivoCierre: string | null;
  becaId: number | null;
  beca: string | null;
  solicitudBeca: SolicitudBecaResumen | null;
};

export type MiInscripcion = Inscripcion & {
  cuotas: Cuota[];
  componentes: SeleccionComponente[];
};

export const listPropuestas = () => apiFetch<PropuestaDisponible[]>('/autogestion/propuestas');

export const getPropuesta = (edicionId: number) =>
  apiFetch<DetallePropuesta>(`/autogestion/propuestas/${edicionId}`);

export type ConsultaEstado = 'PENDIENTE' | 'RESPONDIDA' | 'DESCARTADA';

/** `autor` («Nombre I.») viene solo en las consultas de otros alumnos. */
export type ConsultaAlumno = {
  id: number;
  pregunta: string;
  estado: ConsultaEstado;
  respuesta: string | null;
  esMia: boolean;
  autor: string | null;
  createdAt: string;
  respondidaAt: string | null;
};

export type ConsultasPropuesta = { modo: ConsultasModo; consultas: ConsultaAlumno[] };

export const listConsultas = (edicionId: number) =>
  apiFetch<ConsultasPropuesta>(`/autogestion/propuestas/${edicionId}/consultas`);

export const createConsulta = (edicionId: number, pregunta: string) =>
  apiFetch<ConsultaAlumno>(`/autogestion/propuestas/${edicionId}/consultas`, {
    method: 'POST',
    body: { pregunta },
  });

export const enroll = (edicionId: number) =>
  apiFetch<Inscripcion>('/autogestion/inscripciones', { method: 'POST', body: { edicionId } });

export const listMisInscripciones = () => apiFetch<MiInscripcion[]>('/mis-inscripciones');

export const selectComponente = (inscripcionId: number, ofertaId: number) =>
  apiFetch<SeleccionComponente[]>(`/mis-inscripciones/${inscripcionId}/componentes`, {
    method: 'POST',
    body: { ofertaId },
  });

export const removeComponente = (inscripcionId: number, seleccionId: number) =>
  apiFetch<SeleccionComponente[]>(
    `/mis-inscripciones/${inscripcionId}/componentes/${seleccionId}`,
    { method: 'DELETE' },
  );

/* ---------- Pagos ---------- */

export type PagoEstado = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

export type Pago = {
  id: number;
  alumnoId: number;
  alumno: string;
  dni: string;
  inscripcionId: number;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  cuotaId: number | null;
  cuotaNumero: number | null;
  concepto: string | null;
  medioPagoId: number;
  medioPago: string;
  importe: number;
  fecha: string;
  estado: PagoEstado;
  registradoManual: boolean;
  solicitaFactura: boolean;
  comprobanteNombre: string | null;
  tieneComprobante: boolean;
  validadoPor: string | null;
  validacionAt: string | null;
  motivoRechazo: string | null;
  createdAt: string;
  facturaId: number | null;
  facturaEstado: 'PENDIENTE' | 'GESTIONADA' | null;
  facturaDisponible: boolean;
  /** Importe de la cuota antes de la beca; null si no hubo descuento. */
  cuotaImporteOriginal: number | null;
};

export type CuotaPendiente = {
  id: number;
  inscripcionId: number;
  numero: number;
  concepto: string;
  importe: number;
  importeOriginal: number | null;
  vencimiento: string;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  estadoInscripcion: string;
  pagoEnValidacion: boolean;
  condicion: CuotaCondicion;
};

export type MisPagos = { pagos: Pago[]; cuotasPendientes: CuotaPendiente[] };

export type TipoDocumento = 'CUIT' | 'CUIL' | 'DNI';

export type FacturaInput = {
  tipoComprobante: string | null;
  razonSocial: string;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  condicionFiscalId: number | null;
  domicilioFiscal: string | null;
  emailFacturacion: string | null;
};

export type InformarPagoInput = {
  inscripcionId: number;
  cuotaId: number | null;
  medioPagoId: number;
  importe: number;
  fecha: string;
  comprobante: File | null;
  factura: FacturaInput | null;
};

export const listMisPagos = () => apiFetch<MisPagos>('/mi-legajo/pagos');

/** Multipart: números como texto y la factura como JSON dentro del campo `factura`. */
export function informarPago(input: InformarPagoInput): Promise<Pago> {
  const body = new FormData();
  body.append('inscripcionId', String(input.inscripcionId));
  if (input.cuotaId !== null) body.append('cuotaId', String(input.cuotaId));
  body.append('medioPagoId', String(input.medioPagoId));
  body.append('importe', String(input.importe));
  body.append('fecha', input.fecha);
  body.append('solicitaFactura', String(input.factura !== null));
  if (input.factura) body.append('factura', JSON.stringify(input.factura));
  if (input.comprobante) body.append('comprobante', input.comprobante);
  return apiFetch<Pago>('/mis-pagos', { method: 'POST', body });
}

export const comprobanteUrl = (pagoId: number) => `/api/mis-pagos/${pagoId}/comprobante`;

export const facturaUrl = (pagoId: number) => `/api/mis-pagos/${pagoId}/factura`;

export type DatosTransferencia = {
  alias: string | null;
  cbu: string | null;
  titular: string | null;
  banco: string | null;
};

export const getDatosTransferencia = () =>
  apiFetch<DatosTransferencia>('/autogestion/datos-transferencia');

/* ---------- Becas ---------- */

export type SolicitudBeca = SolicitudBecaResumen & {
  inscripcionId: number;
  inscripcionEstado: InscripcionEstado;
  edicionId: number;
  edicion: string;
  propuesta: string;
  descripcion: string;
  createdAt: string;
};

export const solicitarBeca = (edicionId: number, descripcion: string) =>
  apiFetch<SolicitudBeca>('/autogestion/becas', { method: 'POST', body: { edicionId, descripcion } });

export const solicitarBecaDeInscripcion = (inscripcionId: number, descripcion: string) =>
  apiFetch<SolicitudBeca>(`/mis-inscripciones/${inscripcionId}/beca`, {
    method: 'POST',
    body: { descripcion },
  });

/* ---------- Clases ---------- */

export const listMisClases = () => apiFetch<ClaseAlumno[]>('/autogestion/mis-clases');

/* ---------- Catálogos ---------- */

export type MedioPago = {
  id: number;
  nombre: string;
  activo: boolean;
  requiereComprobante: boolean;
  soloManual: boolean;
};

export type CondicionFiscal = { id: number; nombre: string; activo: boolean };

export const listMediosPago = () => apiFetch<MedioPago[]>('/catalogos/medios-pago');

export const listCondicionesFiscales = () =>
  apiFetch<CondicionFiscal[]>('/catalogos/condiciones-fiscales');

/* ---------- Asistencias ---------- */

export type MiAsistencia = {
  claseId: number;
  inscripcionId: number;
  edicionId: number;
  edicion: string;
  propuesta: string;
  numero: number;
  fecha: string;
  tema: string | null;
  estado: string;
  cuentaFalta: boolean;
  observacion: string | null;
};

export type MisAsistencias = {
  registros: MiAsistencia[];
  faltasTotales: number;
  porEdicion: { edicionId: number; edicion: string; faltas: number }[];
};

export const listMisAsistencias = () => apiFetch<MisAsistencias>('/mi-legajo/asistencias');
