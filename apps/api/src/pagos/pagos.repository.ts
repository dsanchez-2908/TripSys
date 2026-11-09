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
};

export type PagoFilter = {
  estado?: PagoEstado;
  alumnoId?: number;
  edicionId?: number;
  propuestaId?: number;
  search?: string;
  desde?: string;
  hasta?: string;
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

export type CuotaPendiente = Pick<Cuota, 'id' | 'inscripcionId' | 'numero' | 'concepto' | 'importe' | 'vencimiento'> & {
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
  abstract markFacturaGestionada(id: number, userId: number, at: Date, observacion: string | null): Promise<boolean>;

  abstract cuotasPendientesDeAlumno(alumnoId: number): Promise<CuotaPendiente[]>;
  abstract cuotasPendientes(filter: { dueBefore?: string; search?: string }): Promise<CuotaPendiente[]>;
}
