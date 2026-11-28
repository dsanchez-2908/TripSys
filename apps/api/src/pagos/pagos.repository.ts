import type { DocumentType, PagoEstado } from './pago.domain.js';
import type { Cuota } from '../inscripciones/inscripciones.repository.js';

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
  /** La factura ya está cargada y el alumno puede descargarla. */
  facturaDisponible: boolean;
  /** Importe de la cuota antes de aplicar una beca. */
  cuotaImporteOriginal: number | null;
};

export type FacturaFiltro = 'SIN_SOLICITUD' | 'PENDIENTE' | 'GESTIONADA';

export type PagoFilter = {
  estado?: PagoEstado;
  alumnoId?: number;
  /** Texto libre sobre el nombre o el documento del alumno. */
  alumno?: string;
  edicionId?: number;
  propuestaId?: number;
  medioPagoId?: number;
  search?: string;
  desde?: string;
  hasta?: string;
  importeDesde?: number;
  importeHasta?: number;
  solicitaFactura?: boolean;
  facturaEstado?: FacturaFiltro;
  manual?: boolean;
};

export type NewPago = {
  alumnoId: number;
  inscripcionId: number;
  cuotaId: number | null;
  medioPagoId: number;
  importe: number;
  fecha: string;
  comprobanteKey: string | null;
  comprobanteNombre: string | null;
  estado: PagoEstado;
  registradoManual: boolean;
  solicitaFactura: boolean;
  registraUserId: number;
  validaUserId: number | null;
  validacionAt: Date | null;
};

export type SolicitudFactura = {
  id: number;
  pagoId: number;
  alumnoId: number;
  tipoComprobante: string | null;
  razonSocial: string;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  condicionFiscalId: number | null;
  condicionFiscal: string | null;
  domicilioFiscal: string | null;
  emailFacturacion: string | null;
  estado: 'PENDIENTE' | 'GESTIONADA';
  gestionadoPor: string | null;
  gestionAt: string | null;
  observacion: string | null;
  archivoNombre: string | null;
  archivoAt: string | null;
  archivoDisponible: boolean;
  createdAt: string;
  alumno: string;
  propuesta: string;
  edicion: string;
  importe: number;
  fechaPago: string;
  estadoPago: PagoEstado;
};

export type NewSolicitudFactura = {
  tipoComprobante: string | null;
  razonSocial: string;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  condicionFiscalId: number | null;
  domicilioFiscal: string | null;
  emailFacturacion: string | null;
};

export type CuotaPendiente = Pick<Cuota, 'id' | 'inscripcionId' | 'numero' | 'concepto' | 'importe' | 'importeOriginal' | 'vencimiento'> & {
  alumnoId: number;
  alumno: string;
  dni: string;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  estadoInscripcion: string;
  pagoEnValidacion: boolean;
};

export type ComprobanteRef = { key: string; nombre: string; alumnoId: number };

/** Puerto de persistencia de pagos y solicitudes de factura. */
export abstract class PagosRepository {
  abstract insert(pago: NewPago): Promise<number>;
  abstract findById(id: number): Promise<Pago | null>;
  abstract list(filter: PagoFilter): Promise<Pago[]>;
  abstract comprobante(id: number): Promise<ComprobanteRef | null>;
  /** Aprueba/rechaza solo si sigue PENDIENTE: devuelve false si otro usuario ya lo validó. */
  abstract validate(id: number, result: { estado: 'APROBADO' | 'RECHAZADO'; userId: number; at: Date; motivo: string | null }): Promise<boolean>;
  abstract hasPendingPaymentForCuota(cuotaId: number): Promise<boolean>;

  abstract insertFactura(pagoId: number, data: NewSolicitudFactura): Promise<number>;
  abstract listFacturas(filter: { estado?: 'PENDIENTE' | 'GESTIONADA'; search?: string }): Promise<SolicitudFactura[]>;
  abstract findFactura(id: number): Promise<SolicitudFactura | null>;
  /** Guarda el archivo de la factura y marca la solicitud como gestionada (también al reemplazar el archivo). */
  abstract attachFactura(id: number, file: { key: string; nombre: string }, userId: number, at: Date, observacion: string | null): Promise<void>;
  abstract facturaArchivo(pagoId: number): Promise<ComprobanteRef | null>;

  abstract cuotasPendientesDeAlumno(alumnoId: number): Promise<CuotaPendiente[]>;
  abstract cuotasPendientes(filter: { dueBefore?: string; search?: string }): Promise<CuotaPendiente[]>;
}
