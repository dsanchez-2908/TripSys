import { apiFetch } from './http';
import { buildQuery } from './query';
import type { Cuota, CuotaCondicion } from './inscripciones';

export const PAGO_ESTADOS = ['PENDIENTE', 'APROBADO', 'RECHAZADO'] as const;
export type PagoEstado = (typeof PAGO_ESTADOS)[number];

export const DOCUMENT_TYPES = ['CUIT', 'CUIL', 'DNI'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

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
};

export type FacturaData = {
  tipoComprobante: string | null;
  razonSocial: string;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  condicionFiscalId: number | null;
  domicilioFiscal: string | null;
  emailFacturacion: string | null;
};

export type SolicitudFactura = FacturaData & {
  id: number;
  pagoId: number;
  condicionFiscal: string | null;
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

export type CuotaPendiente = Pick<
  Cuota,
  'id' | 'inscripcionId' | 'numero' | 'concepto' | 'importe' | 'vencimiento'
> & {
  alumnoId: number;
  alumno: string;
  dni: string;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  estadoInscripcion: string;
  pagoEnValidacion: boolean;
  condicion: CuotaCondicion;
};

export type PagosDeAlumno = { pagos: Pago[]; cuotasPendientes: CuotaPendiente[] };

export type ManualPagoInput = {
  inscripcionId: number;
  cuotaId: number | null;
  medioPagoId: number;
  importe: number;
  fecha: string;
  factura: FacturaData | null;
  comprobante: File | null;
};

/** Ruta del comprobante para `<img>`/`<iframe>`: la cookie de sesión viaja sola. */
export const comprobanteUrl = (pagoId: number) => `/api/pagos/${pagoId}/comprobante`;

export function listPagos(filter: PagoFilter = {}): Promise<Pago[]> {
  return apiFetch<Pago[]>(`/pagos${buildQuery(filter)}`);
}

export function getPago(id: number): Promise<Pago> {
  return apiFetch<Pago>(`/pagos/${id}`);
}

export function approvePago(id: number): Promise<Pago> {
  return apiFetch<Pago>(`/pagos/${id}/aprobar`, { method: 'POST' });
}

export function rejectPago(id: number, motivo: string): Promise<Pago> {
  return apiFetch<Pago>(`/pagos/${id}/rechazar`, { method: 'POST', body: { motivo } });
}

/** Multipart: los números viajan como texto y la factura como JSON dentro de un campo. */
export function registerManualPago(input: ManualPagoInput): Promise<Pago> {
  const body = new FormData();
  body.append('inscripcionId', String(input.inscripcionId));
  if (input.cuotaId !== null) body.append('cuotaId', String(input.cuotaId));
  body.append('medioPagoId', String(input.medioPagoId));
  body.append('importe', String(input.importe));
  body.append('fecha', input.fecha);
  body.append('solicitaFactura', String(input.factura !== null));
  if (input.factura) body.append('factura', JSON.stringify(input.factura));
  if (input.comprobante) body.append('comprobante', input.comprobante);
  return apiFetch<Pago>('/pagos/manual', { method: 'POST', body });
}

export function listFacturas(estado?: 'PENDIENTE' | 'GESTIONADA'): Promise<SolicitudFactura[]> {
  return apiFetch<SolicitudFactura[]>(`/facturas${buildQuery({ estado })}`);
}

export function gestionarFactura(id: number, observacion: string | null): Promise<SolicitudFactura> {
  return apiFetch<SolicitudFactura>(`/facturas/${id}/gestionar`, {
    method: 'POST',
    body: { observacion },
  });
}

export function listCuotasVencidas(): Promise<CuotaPendiente[]> {
  return apiFetch<CuotaPendiente[]>('/cuotas/vencidas');
}

export function getPagosDeAlumno(alumnoId: number): Promise<PagosDeAlumno> {
  return apiFetch<PagosDeAlumno>(`/alumnos/${alumnoId}/pagos`);
}
