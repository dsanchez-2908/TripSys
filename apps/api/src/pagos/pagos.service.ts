import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlumnosRepository } from '../alumnos/alumnos.repository.js';
import { CatalogosService } from '../catalogos/catalogos.service.js';
import { Clock, todayInArgentina } from '../common/clock.js';
import type { Env } from '../config/env.schema.js';
import { Transactions } from '../database/transactions.js';
import { FilesService, type UploadedFile } from '../files/files.service.js';
import { History } from '../history/history.js';
import { type CuotaCondicion, cuotaCondicion } from '../inscripciones/inscripcion.domain.js';
import { InscripcionesService } from '../inscripciones/inscripciones.service.js';
import type { Inscripcion } from '../inscripciones/inscripciones.repository.js';
import { EmailService } from '../notifications/email.js';
import { SettingsService } from '../settings/settings.service.js';
import type { CurrentUser } from '../users/current-user.js';
import { UsersService } from '../users/users.service.js';
import { buildFacturaDisponibleEmail, buildPagoPendienteEmail, buildPagoRechazadoEmail } from './pago-emails.js';
import { type FacturaData, type PagoEstado, assertValidFacturaData, canValidate, normalizeDocument } from './pago.domain.js';
import {
  type ComprobanteRef,
  type CuotaPendiente,
  type Pago,
  type PagoFilter,
  PagosRepository,
  type SolicitudFactura,
} from './pagos.repository.js';

export type InformPagoInput = {
  inscripcionId: number;
  cuotaId: number | null;
  medioPagoId: number;
  importe: number;
  fecha: string;
  factura: FacturaData | null;
};

export type CuotaPendienteView = CuotaPendiente & { condicion: CuotaCondicion };

export type PagosDeAlumno = { pagos: Pago[]; cuotasPendientes: CuotaPendienteView[] };

export type DatosTransferencia = { alias: string | null; cbu: string | null; titular: string | null; banco: string | null };

const FACTURA_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'];

@Injectable()
export class PagosService {
  constructor(
    private readonly repository: PagosRepository,
    private readonly inscripciones: InscripcionesService,
    private readonly alumnos: AlumnosRepository,
    private readonly catalogos: CatalogosService,
    private readonly files: FilesService,
    private readonly email: EmailService,
    private readonly users: UsersService,
    private readonly settings: SettingsService,
    private readonly history: History,
    private readonly transactions: Transactions,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  list(filter: PagoFilter): Promise<Pago[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Pago> {
    const pago = await this.repository.findById(id);
    if (!pago) throw new NotFoundException('Pago inexistente');
    return pago;
  }

  /** Circuito del alumno: informa el pago con su comprobante; queda pendiente de validación y se avisa a Administración/Contaduría. */
  async inform(user: CurrentUser, input: InformPagoInput, file: UploadedFile | undefined): Promise<Pago> {
    if (user.alumnoId === null) throw new NotFoundException('El usuario no es alumno');
    const inscripcion = await this.inscripciones.get(input.inscripcionId);
    if (inscripcion.alumnoId !== user.alumnoId) throw new NotFoundException('Inscripción inexistente');
    this.assertNoBecaPending(inscripcion, 'Tu solicitud de beca está en evaluación: cuando se resuelva vas a poder informar el pago.');

    const medio = await this.catalogos.get('medios-pago', input.medioPagoId);
    if (!medio.activo) throw new BadRequestException('El medio de pago está inactivo');
    if (medio.soloManual) throw new BadRequestException(`${medio.nombre} se paga en persona en la Escuela: Administración lo registra por vos`);
    if (medio.requiereComprobante && !file) throw new BadRequestException('Adjuntá el comprobante de pago');

    const cuotaId = await this.resolveCuota(inscripcion.id, input.cuotaId);
    this.assertPaymentData(input);
    if (await this.repository.hasPendingPaymentForCuota(cuotaId)) {
      throw new ConflictException('Ya informaste un pago para esta cuota y está pendiente de validación');
    }
    if (input.factura) assertValidFacturaData(input.factura);

    const stored = file ? await this.files.save('comprobantes', file) : null;
    const id = await this.transactions.run(async () => {
      const pagoId = await this.repository.insert({
        alumnoId: inscripcion.alumnoId,
        inscripcionId: inscripcion.id,
        cuotaId,
        medioPagoId: input.medioPagoId,
        importe: input.importe,
        fecha: input.fecha,
        comprobanteKey: stored?.key ?? null,
        comprobanteNombre: stored?.originalName ?? null,
        estado: 'PENDIENTE',
        registradoManual: false,
        solicitaFactura: input.factura !== null,
        registraUserId: user.id,
        validaUserId: null,
        validacionAt: null,
      });
      if (input.factura) await this.repository.insertFactura(pagoId, normalizeFactura(input.factura));
      await this.history.record({ entity: 'PAGO', entityId: pagoId, action: 'PAGO_INFORMADO', detail: { importe: input.importe, cuotaId }, userId: user.id });
      return pagoId;
    });

    const pago = await this.get(id);
    await this.notifyPendingPayment(pago, file);
    return pago;
  }

  /** Cobro en persona (efectivo/tarjeta): lo registra Administración o Contaduría y queda aprobado en el acto. */
  async registerManual(user: CurrentUser, input: InformPagoInput, file: UploadedFile | undefined): Promise<Pago> {
    const inscripcion = await this.inscripciones.get(input.inscripcionId);
    this.assertNoBecaPending(inscripcion, 'El alumno tiene una solicitud de beca en evaluación: resolvela antes de registrar un pago.');
    const medio = await this.catalogos.get('medios-pago', input.medioPagoId);
    if (!medio.activo) throw new BadRequestException('El medio de pago está inactivo');
    const cuotaId = await this.resolveCuota(inscripcion.id, input.cuotaId);
    this.assertPaymentData(input);
    if (input.factura) assertValidFacturaData(input.factura);

    const stored = file ? await this.files.save('comprobantes', file) : null;
    const now = this.clock.now();
    const id = await this.transactions.run(async () => {
      const pagoId = await this.repository.insert({
        alumnoId: inscripcion.alumnoId,
        inscripcionId: inscripcion.id,
        cuotaId,
        medioPagoId: input.medioPagoId,
        importe: input.importe,
        fecha: input.fecha,
        comprobanteKey: stored?.key ?? null,
        comprobanteNombre: stored?.originalName ?? null,
        estado: 'APROBADO',
        registradoManual: true,
        solicitaFactura: input.factura !== null,
        registraUserId: user.id,
        validaUserId: user.id,
        validacionAt: now,
      });
      if (input.factura) await this.repository.insertFactura(pagoId, normalizeFactura(input.factura));
      await this.inscripciones.applyApprovedPayment(inscripcion.id, cuotaId, user.id);
      await this.history.record({ entity: 'PAGO', entityId: pagoId, action: 'PAGO_REGISTRADO_MANUAL', detail: { importe: input.importe, cuotaId }, userId: user.id });
      return pagoId;
    });
    return this.get(id);
  }

  /** Aprobar un pago actualiza la cuota, la inscripción (confirmación) y el acceso a la cursada, todo en la misma transacción. */
  async approve(user: CurrentUser, id: number): Promise<Pago> {
    const pago = await this.get(id);
    if (!canValidate(pago.estado)) throw new ConflictException(`El pago ya está ${pago.estado}`);
    await this.transactions.run(async () => {
      if (!(await this.repository.validate(id, { estado: 'APROBADO', userId: user.id, at: this.clock.now(), motivo: null }))) {
        throw new ConflictException('El pago ya fue validado por otra persona');
      }
      await this.inscripciones.applyApprovedPayment(pago.inscripcionId, pago.cuotaId, user.id);
      await this.history.record({ entity: 'PAGO', entityId: id, action: 'PAGO_APROBADO', userId: user.id });
    });
    return this.get(id);
  }

  async reject(user: CurrentUser, id: number, motivo: string): Promise<Pago> {
    const pago = await this.get(id);
    if (!canValidate(pago.estado)) throw new ConflictException(`El pago ya está ${pago.estado}`);
    await this.transactions.run(async () => {
      if (!(await this.repository.validate(id, { estado: 'RECHAZADO', userId: user.id, at: this.clock.now(), motivo }))) {
        throw new ConflictException('El pago ya fue validado por otra persona');
      }
      await this.history.record({ entity: 'PAGO', entityId: id, action: 'PAGO_RECHAZADO', detail: { motivo }, userId: user.id });
    });
    const rejected = await this.get(id);
    const alumno = await this.alumnos.findById(rejected.alumnoId);
    if (alumno?.email) await this.email.send(buildPagoRechazadoEmail(rejected, motivo, alumno.email));
    return rejected;
  }

  /** El alumno solo descarga sus comprobantes; el personal autorizado descarga cualquiera. */
  async comprobante(user: CurrentUser, id: number): Promise<{ content: Buffer; contentType: string; nombre: string }> {
    const ref = await this.repository.comprobante(id);
    if (!ref || (user.role === 'ALUMNO' && ref.alumnoId !== user.alumnoId)) throw new NotFoundException('Comprobante inexistente');
    return this.readFile(ref);
  }

  async pagosDeAlumno(alumnoId: number): Promise<PagosDeAlumno> {
    const today = todayInArgentina(this.clock);
    const tolerance = await this.settings.number('pago.toleranciaDias', 5);
    return {
      pagos: await this.repository.list({ alumnoId }),
      cuotasPendientes: (await this.repository.cuotasPendientesDeAlumno(alumnoId)).map((cuota) => ({
        ...cuota,
        condicion: cuotaCondicion({ estado: 'PENDIENTE', vencimiento: cuota.vencimiento }, today, tolerance),
      })),
    };
  }

  /** Cuotas ya vencidas (en gracia o fuera de tolerancia), para el seguimiento de Contaduría. */
  async cuotasVencidas(search?: string): Promise<CuotaPendienteView[]> {
    const today = todayInArgentina(this.clock);
    const tolerance = await this.settings.number('pago.toleranciaDias', 5);
    return (await this.repository.cuotasPendientes({ dueBefore: today, search })).map((cuota) => ({
      ...cuota,
      condicion: cuotaCondicion({ estado: 'PENDIENTE', vencimiento: cuota.vencimiento }, today, tolerance),
    }));
  }

  listFacturas(filter: { estado?: 'PENDIENTE' | 'GESTIONADA'; search?: string }): Promise<SolicitudFactura[]> {
    return this.repository.listFacturas(filter);
  }

  /** Se sube el archivo de la factura emitida: la solicitud queda gestionada y se le avisa al alumno que ya puede descargarla. */
  async cargarFactura(user: CurrentUser, id: number, file: UploadedFile | undefined, observacion: string | null): Promise<SolicitudFactura> {
    const factura = await this.repository.findFactura(id);
    if (!factura) throw new NotFoundException('Solicitud de factura inexistente');
    if (factura.estadoPago !== 'APROBADO') throw new ConflictException('Solo se factura un pago aprobado');
    const previous = await this.repository.facturaArchivo(factura.pagoId);
    const stored = await this.files.save('facturas', file, FACTURA_EXTENSIONS);
    await this.transactions.run(async () => {
      await this.repository.attachFactura(id, { key: stored.key, nombre: stored.originalName }, user.id, this.clock.now(), observacion);
      await this.history.record({ entity: 'PAGO', entityId: factura.pagoId, action: 'FACTURA_CARGADA', detail: { archivo: stored.originalName, observacion }, userId: user.id });
    });
    if (previous) await this.files.remove(previous.key);

    const alumno = await this.alumnos.findById(factura.alumnoId);
    if (alumno?.email) {
      const link = `${this.config.get('APP_PUBLIC_URL', { infer: true }).replace(/\/$/, '')}/alumno/pagos`;
      await this.email.send(buildFacturaDisponibleEmail(factura, link, alumno.email, previous !== null));
    }
    return (await this.repository.findFactura(id))!;
  }

  /** El alumno descarga la factura de sus pagos; el personal autorizado, cualquiera. */
  async factura(user: CurrentUser, pagoId: number): Promise<{ content: Buffer; contentType: string; nombre: string }> {
    const ref = await this.repository.facturaArchivo(pagoId);
    if (!ref || (user.role === 'ALUMNO' && ref.alumnoId !== user.alumnoId)) throw new NotFoundException('La factura todavía no está disponible');
    return this.readFile(ref);
  }

  /** Datos de la cuenta a la que el alumno transfiere; vacío si Administración no los configuró. */
  async datosTransferencia(): Promise<DatosTransferencia> {
    return {
      alias: (await this.settings.text('pago.alias', '')).trim() || null,
      cbu: (await this.settings.text('pago.cbu', '')).trim() || null,
      titular: (await this.settings.text('pago.titular', '')).trim() || null,
      banco: (await this.settings.text('pago.banco', '')).trim() || null,
    };
  }

  private async resolveCuota(inscripcionId: number, cuotaId: number | null): Promise<number> {
    const cuotas = await this.inscripciones.cuotas(inscripcionId);
    if (cuotaId !== null) {
      const cuota = cuotas.find((item) => item.id === cuotaId);
      if (!cuota) throw new BadRequestException('La cuota no pertenece a la inscripción');
      if (cuota.estado !== 'PENDIENTE') throw new BadRequestException('La cuota ya está paga o anulada');
      return cuota.id;
    }
    const next = cuotas.find((item) => item.estado === 'PENDIENTE');
    if (!next) throw new BadRequestException('La inscripción no tiene cuotas pendientes de pago');
    return next.id;
  }

  private assertNoBecaPending(inscripcion: Inscripcion, message: string): void {
    if (inscripcion.solicitudBeca?.estado === 'PENDIENTE') throw new ConflictException(message);
  }

  private assertPaymentData(input: Pick<InformPagoInput, 'importe' | 'fecha'>): void {
    if (input.importe <= 0) throw new BadRequestException('El importe debe ser mayor a 0');
    if (input.fecha > todayInArgentina(this.clock)) throw new BadRequestException('La fecha de pago no puede ser futura');
  }

  private async readFile(ref: ComprobanteRef): Promise<{ content: Buffer; contentType: string; nombre: string }> {
    return { content: await this.files.read(ref.key), contentType: this.files.contentTypeOf(ref.nombre), nombre: ref.nombre };
  }

  /** Avisa a Administración/Contaduría con los datos del pago, el comprobante adjunto y el enlace de validación. */
  private async notifyPendingPayment(pago: Pago, file: UploadedFile | undefined): Promise<void> {
    const recipients = await this.paymentRecipients();
    const link = `${this.config.get('APP_PUBLIC_URL', { infer: true }).replace(/\/$/, '')}/pagos/${pago.id}/validar`;
    const attachment = file ? { filename: file.originalname, content: file.buffer } : undefined;
    await this.email.send(buildPagoPendienteEmail(pago, link, recipients, attachment));
  }

  private async paymentRecipients(): Promise<string[]> {
    const configured = (await this.settings.text('email.destinatariosPagos', ''))
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean);
    if (configured.length > 0) return configured;
    const staff = await this.users.listActiveByRoles(['ADMINISTRADOR', 'CONTADURIA']);
    return [...new Set(staff.map((user) => user.email).filter((email): email is string => Boolean(email)))];
  }
}

function normalizeFactura(data: FacturaData) {
  return { ...data, numeroDocumento: normalizeDocument(data.numeroDocumento) };
}

export type { PagoEstado };
