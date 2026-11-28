import { Injectable } from '@nestjs/common';
import { toDbDateTime, toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import {
  type ComprobanteRef,
  type CuotaPendiente,
  type NewPago,
  type NewSolicitudFactura,
  type Pago,
  type PagoFilter,
  PagosRepository,
  type SolicitudFactura,
} from './pagos.repository.js';
import type { DocumentType, PagoEstado } from './pago.domain.js';

type Row = Record<string, unknown>;

@Injectable()
export class KnexPagosRepository extends PagosRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async insert(pago: NewPago): Promise<number> {
    const [id] = await this.connection.current()('TD_PAGOS').insert({
      cdAlumno: pago.alumnoId,
      cdInscripcion: pago.inscripcionId,
      cdCuota: pago.cuotaId,
      cdMedioPago: pago.medioPagoId,
      nuImporte: pago.importe,
      fePago: pago.fecha,
      dsComprobanteArchivo: pago.comprobanteKey,
      dsComprobanteNombre: pago.comprobanteNombre,
      dsEstado: pago.estado,
      snRegistradoManual: pago.registradoManual ? 1 : 0,
      snSolicitaFactura: pago.solicitaFactura ? 1 : 0,
      cdUsuarioRegistra: pago.registraUserId,
      cdUsuarioValida: pago.validaUserId,
      feValidacion: pago.validacionAt ? toDbDateTime(pago.validacionAt) : null,
    });
    return id;
  }

  async findById(id: number): Promise<Pago | null> {
    const row = await this.connection.current()('VW_PAGOS_DETALLE').where({ cdPago: id }).first();
    return row ? toPago(row) : null;
  }

  async list(filter: PagoFilter): Promise<Pago[]> {
    const query = this.connection.current()('VW_PAGOS_DETALLE').orderBy('cdPago', 'desc');
    if (filter.estado) query.where('dsEstado', filter.estado);
    if (filter.alumnoId) query.where('cdAlumno', filter.alumnoId);
    if (filter.alumno) {
      const term = `%${filter.alumno}%`;
      query.where((builder) => builder.where('dsAlumno', 'like', term).orWhere('dsDni', 'like', term));
    }
    if (filter.edicionId) query.where('cdEdicion', filter.edicionId);
    if (filter.propuestaId) query.where('cdPropuesta', filter.propuestaId);
    if (filter.medioPagoId) query.where('cdMedioPago', filter.medioPagoId);
    if (filter.desde) query.where('fePago', '>=', filter.desde);
    if (filter.hasta) query.where('fePago', '<=', filter.hasta);
    if (filter.importeDesde !== undefined) query.where('nuImporte', '>=', filter.importeDesde);
    if (filter.importeHasta !== undefined) query.where('nuImporte', '<=', filter.importeHasta);
    if (filter.solicitaFactura !== undefined) query.where('snSolicitaFactura', filter.solicitaFactura ? 1 : 0);
    if (filter.manual !== undefined) query.where('snRegistradoManual', filter.manual ? 1 : 0);
    if (filter.facturaEstado === 'SIN_SOLICITUD') query.whereNull('cdSolicitudFactura');
    else if (filter.facturaEstado) query.where('dsEstadoFactura', filter.facturaEstado);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) => builder.where('dsAlumno', 'like', term).orWhere('dsDni', 'like', term).orWhere('dsPropuesta', 'like', term).orWhere('dsEdicion', 'like', term));
    }
    return (await query).map(toPago);
  }

  async comprobante(id: number): Promise<ComprobanteRef | null> {
    const row = await this.connection.current()('TD_PAGOS').where({ cdPago: id }).whereNotNull('dsComprobanteArchivo').first('dsComprobanteArchivo', 'dsComprobanteNombre', 'cdAlumno');
    return row ? { key: row.dsComprobanteArchivo, nombre: row.dsComprobanteNombre ?? 'comprobante', alumnoId: row.cdAlumno } : null;
  }

  async validate(id: number, result: { estado: 'APROBADO' | 'RECHAZADO'; userId: number; at: Date; motivo: string | null }): Promise<boolean> {
    const updated = await this.connection
      .current()('TD_PAGOS')
      .where({ cdPago: id, dsEstado: 'PENDIENTE' })
      .update({
        dsEstado: result.estado,
        cdUsuarioValida: result.userId,
        feValidacion: toDbDateTime(result.at),
        dsMotivoRechazo: result.estado === 'RECHAZADO' ? result.motivo : null,
      });
    return updated === 1;
  }

  async hasPendingPaymentForCuota(cuotaId: number): Promise<boolean> {
    return (await this.connection.current()('TD_PAGOS').where({ cdCuota: cuotaId, dsEstado: 'PENDIENTE' }).first('cdPago')) !== undefined;
  }

  async insertFactura(pagoId: number, data: NewSolicitudFactura): Promise<number> {
    const [id] = await this.connection.current()('TD_SOLICITUDES_FACTURA').insert({
      cdPago: pagoId,
      dsTipoComprobante: data.tipoComprobante,
      dsRazonSocial: data.razonSocial,
      dsTipoDocumento: data.tipoDocumento,
      dsNumeroDocumento: data.numeroDocumento,
      cdCondicionFiscal: data.condicionFiscalId,
      dsDomicilioFiscal: data.domicilioFiscal,
      dsEmailFacturacion: data.emailFacturacion,
    });
    return id;
  }

  async listFacturas(filter: { estado?: 'PENDIENTE' | 'GESTIONADA'; search?: string }): Promise<SolicitudFactura[]> {
    const query = this.facturasQuery().orderBy('f.cdSolicitudFactura', 'desc');
    if (filter.estado) query.where('f.dsEstado', filter.estado);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) => builder.where('f.dsRazonSocial', 'like', term).orWhere('f.dsNumeroDocumento', 'like', term).orWhere('v.dsAlumno', 'like', term).orWhere('v.dsPropuesta', 'like', term));
    }
    return (await query).map(toFactura);
  }

  async findFactura(id: number): Promise<SolicitudFactura | null> {
    const row = await this.facturasQuery().where('f.cdSolicitudFactura', id).first();
    return row ? toFactura(row) : null;
  }

  async attachFactura(id: number, file: { key: string; nombre: string }, userId: number, at: Date, observacion: string | null): Promise<void> {
    await this.connection.current()('TD_SOLICITUDES_FACTURA').where({ cdSolicitudFactura: id }).update({
      dsEstado: 'GESTIONADA',
      dsArchivo: file.key,
      dsArchivoNombre: file.nombre,
      feArchivo: toDbDateTime(at),
      cdUsuarioGestion: userId,
      feGestion: toDbDateTime(at),
      dsObservacion: observacion,
    });
  }

  async facturaArchivo(pagoId: number): Promise<ComprobanteRef | null> {
    const row = await this.connection
      .current()('TD_SOLICITUDES_FACTURA as f')
      .join('TD_PAGOS as p', 'p.cdPago', 'f.cdPago')
      .where('f.cdPago', pagoId)
      .whereNotNull('f.dsArchivo')
      .first('f.dsArchivo', 'f.dsArchivoNombre', 'p.cdAlumno');
    return row ? { key: row.dsArchivo, nombre: row.dsArchivoNombre ?? 'factura', alumnoId: row.cdAlumno } : null;
  }

  async cuotasPendientesDeAlumno(alumnoId: number): Promise<CuotaPendiente[]> {
    const rows = await this.connection.current()('VW_CUOTAS_PENDIENTES').where({ cdAlumno: alumnoId }).orderBy('feVencimiento');
    return rows.map(toCuotaPendiente);
  }

  async cuotasPendientes(filter: { dueBefore?: string; search?: string }): Promise<CuotaPendiente[]> {
    const query = this.connection.current()('VW_CUOTAS_PENDIENTES').orderBy('feVencimiento');
    if (filter.dueBefore) query.where('feVencimiento', '<', filter.dueBefore);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) => builder.where('dsAlumno', 'like', term).orWhere('dsDni', 'like', term).orWhere('dsPropuesta', 'like', term));
    }
    return (await query).map(toCuotaPendiente);
  }

  private facturasQuery() {
    return this.connection
      .current()('TD_SOLICITUDES_FACTURA as f')
      .join('VW_PAGOS_DETALLE as v', 'v.cdPago', 'f.cdPago')
      .leftJoin('TD_CONDICIONES_FISCALES as cf', 'cf.cdCondicionFiscal', 'f.cdCondicionFiscal')
      .leftJoin('TD_USUARIOS as ug', 'ug.cdUsuario', 'f.cdUsuarioGestion')
      .select('f.*', 'cf.dsCondicionFiscal', 'v.cdAlumno', 'v.dsAlumno', 'v.dsPropuesta', 'v.dsEdicion', 'v.nuImporte', 'v.fePago', 'v.dsEstado as dsEstadoPago', this.connection.current().raw("CONCAT(ug.dsApellido, ', ', ug.dsNombre) AS dsUsuarioGestion"));
  }
}

function toPago(row: Row): Pago {
  return {
    id: row.cdPago as number,
    alumnoId: row.cdAlumno as number,
    alumno: row.dsAlumno as string,
    dni: row.dsDni as string,
    inscripcionId: row.cdInscripcion as number,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    cuotaId: (row.cdCuota as number | null) ?? null,
    cuotaNumero: (row.nuCuota as number | null) ?? null,
    concepto: (row.dsConcepto as string | null) ?? null,
    medioPagoId: row.cdMedioPago as number,
    medioPago: row.dsMedioPago as string,
    importe: row.nuImporte as number,
    fecha: row.fePago as string,
    estado: row.dsEstado as PagoEstado,
    registradoManual: row.snRegistradoManual === 1,
    solicitaFactura: row.snSolicitaFactura === 1,
    comprobanteNombre: (row.dsComprobanteNombre as string | null) ?? null,
    tieneComprobante: Number(row.snTieneComprobante) === 1,
    validadoPor: (row.dsUsuarioValida as string | null) ?? null,
    validacionAt: toIso(row.feValidacion as string | null),
    motivoRechazo: (row.dsMotivoRechazo as string | null) ?? null,
    createdAt: toIso(row.feAlta as string)!,
    facturaId: (row.cdSolicitudFactura as number | null) ?? null,
    facturaEstado: (row.dsEstadoFactura as Pago['facturaEstado']) ?? null,
    facturaDisponible: Number(row.snFacturaDisponible) === 1,
    cuotaImporteOriginal: row.nuCuotaImporteOriginal === null || row.nuCuotaImporteOriginal === undefined ? null : Number(row.nuCuotaImporteOriginal),
  };
}

function toFactura(row: Row): SolicitudFactura {
  return {
    id: row.cdSolicitudFactura as number,
    pagoId: row.cdPago as number,
    alumnoId: row.cdAlumno as number,
    tipoComprobante: (row.dsTipoComprobante as string | null) ?? null,
    razonSocial: row.dsRazonSocial as string,
    tipoDocumento: row.dsTipoDocumento as DocumentType,
    numeroDocumento: row.dsNumeroDocumento as string,
    condicionFiscalId: (row.cdCondicionFiscal as number | null) ?? null,
    condicionFiscal: (row.dsCondicionFiscal as string | null) ?? null,
    domicilioFiscal: (row.dsDomicilioFiscal as string | null) ?? null,
    emailFacturacion: (row.dsEmailFacturacion as string | null) ?? null,
    estado: row.dsEstado as SolicitudFactura['estado'],
    gestionadoPor: (row.dsUsuarioGestion as string | null) ?? null,
    gestionAt: toIso(row.feGestion as string | null),
    observacion: (row.dsObservacion as string | null) ?? null,
    archivoNombre: (row.dsArchivoNombre as string | null) ?? null,
    archivoAt: toIso(row.feArchivo as string | null),
    archivoDisponible: row.dsArchivo !== null && row.dsArchivo !== undefined,
    createdAt: toIso(row.feAlta as string)!,
    alumno: row.dsAlumno as string,
    propuesta: row.dsPropuesta as string,
    edicion: row.dsEdicion as string,
    importe: row.nuImporte as number,
    fechaPago: row.fePago as string,
    estadoPago: row.dsEstadoPago as PagoEstado,
  };
}

function toCuotaPendiente(row: Row): CuotaPendiente {
  return {
    id: row.cdCuota as number,
    inscripcionId: row.cdInscripcion as number,
    numero: row.nuCuota as number,
    concepto: row.dsConcepto as string,
    importe: row.nuImporte as number,
    importeOriginal: row.nuImporteOriginal === null || row.nuImporteOriginal === undefined ? null : Number(row.nuImporteOriginal),
    vencimiento: row.feVencimiento as string,
    alumnoId: row.cdAlumno as number,
    alumno: row.dsAlumno as string,
    dni: row.dsDni as string,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    estadoInscripcion: row.dsEstadoInscripcion as string,
    pagoEnValidacion: Number(row.snPagoEnValidacion) === 1,
  };
}
