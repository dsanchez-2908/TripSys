import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlumnosRepository } from '../alumnos/alumnos.repository.js';
import { CatalogosService } from '../catalogos/catalogos.service.js';
import { Clock } from '../common/clock.js';
import type { Env } from '../config/env.schema.js';
import { Transactions } from '../database/transactions.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { History } from '../history/history.js';
import type { Inscripcion } from '../inscripciones/inscripciones.repository.js';
import { InscripcionesService } from '../inscripciones/inscripciones.service.js';
import { EmailService } from '../notifications/email.js';
import { type BecaAplicaA, type BecaDecision, assertValidBecaDecision } from '../propuestas/arancel.domain.js';
import { PropuestasService } from '../propuestas/propuestas.service.js';
import { SettingsService } from '../settings/settings.service.js';
import type { CurrentUser } from '../users/current-user.js';
import { UsersService } from '../users/users.service.js';
import { buildBecaResueltaEmail, buildBecaSolicitadaEmail } from './beca-emails.js';
import { BecasRepository, type SolicitudBeca, type SolicitudBecaFilter } from './becas.repository.js';

export type ApproveInput = {
  /** Beca del catálogo usada como plantilla de porcentaje/monto. */
  becaId?: number;
  porcentaje?: number;
  monto?: number;
  aplicaA?: BecaAplicaA;
  observacion: string | null;
};

@Injectable()
export class BecasService {
  constructor(
    private readonly repository: BecasRepository,
    private readonly inscripciones: InscripcionesService,
    private readonly ediciones: EdicionesService,
    private readonly propuestas: PropuestasService,
    private readonly catalogos: CatalogosService,
    private readonly alumnos: AlumnosRepository,
    private readonly users: UsersService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
    private readonly history: History,
    private readonly transactions: Transactions,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  list(filter: SolicitudBecaFilter): Promise<SolicitudBeca[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<SolicitudBeca> {
    const solicitud = await this.repository.findById(id);
    if (!solicitud) throw new NotFoundException('Solicitud de beca inexistente');
    return solicitud;
  }

  countPending(): Promise<number> {
    return this.repository.countPending();
  }

  /** Requisitos de beca vigentes: los de la edición y, si no tiene, los de la propuesta. */
  async requisitosOf(propuestaId: number, edicionId: number): Promise<string | null> {
    const edicion = await this.ediciones.get(edicionId);
    const propuesta = await this.propuestas.get(propuestaId);
    return edicion.requisitosBeca?.trim() || propuesta.requisitosBeca?.trim() || null;
  }

  /** La edición ofrece becas: tiene requisitos cargados y un arancel a descontar. */
  async assertOffered(edicionId: number): Promise<string> {
    const edicion = await this.ediciones.get(edicionId);
    const requisitos = await this.requisitosOf(edicion.propuestaId, edicionId);
    if (!requisitos) throw new BadRequestException('Esta propuesta no ofrece becas');
    const arancel = await this.propuestas.effectiveArancel(edicion.propuestaId, edicionId);
    if (!arancel || arancel.tipo === 'GRATUITA') throw new BadRequestException('La propuesta es gratuita: no hay nada que becar');
    return requisitos;
  }

  /**
   * El alumno pide una beca para su inscripción (con la vacante reservada o en lista de espera).
   * Solo si todavía no pagó nada y no pidió antes: es una solicitud por inscripción.
   */
  async request(user: CurrentUser, inscripcionId: number, descripcion: string): Promise<SolicitudBeca> {
    const inscripcion = await this.inscripciones.get(inscripcionId);
    if (inscripcion.alumnoId !== user.alumnoId) throw new NotFoundException('Inscripción inexistente');
    if (!['PENDIENTE_PAGO', 'LISTA_ESPERA'].includes(inscripcion.estado)) {
      throw new ConflictException('La beca se solicita antes de confirmar la inscripción con el primer pago');
    }
    if (inscripcion.solicitudBeca) throw new ConflictException('Ya pediste una beca para esta inscripción');
    if (await this.repository.hasPayments(inscripcionId)) throw new ConflictException('Ya informaste un pago: la beca no se puede pedir después');
    const requisitos = await this.assertOffered(inscripcion.edicionId);

    const id = await this.transactions.run(async () => {
      const solicitudId = await this.repository.insert({ inscripcionId, alumnoId: inscripcion.alumnoId, descripcion, requisitos });
      await this.history.record({ entity: 'INSCRIPCION', entityId: inscripcionId, action: 'BECA_SOLICITADA', detail: { solicitudId }, userId: user.id });
      return solicitudId;
    });
    const solicitud = await this.get(id);
    const recipients = await this.evaluatorEmails();
    await this.email.send(buildBecaSolicitadaEmail(solicitud, `${this.baseUrl()}/admin/becas`, recipients));
    return solicitud;
  }

  /**
   * Aprueba con el descuento que decide quien evalúa (porcentaje o monto, sobre todo/matrícula/cuotas).
   * Recalcula las cuotas pendientes y, si no queda nada que pagar, confirma la inscripción.
   */
  async approve(actor: CurrentUser, id: number, input: ApproveInput): Promise<SolicitudBeca> {
    const solicitud = await this.get(id);
    if (solicitud.estado !== 'PENDIENTE') throw new ConflictException(`La solicitud ya está ${solicitud.estado}`);
    const { decision, becaId } = await this.resolveDecision(input);

    await this.transactions.run(async () => {
      const approved = await this.repository.approve(id, { ...decision, becaId, observacion: input.observacion, userId: actor.id, at: this.clock.now() });
      if (!approved) throw new ConflictException('La solicitud ya fue resuelta por otra persona');
      await this.inscripciones.applyBeca(solicitud.inscripcionId, decision, actor.id);
      await this.inscripciones.restartReservation(solicitud.inscripcionId);
      await this.history.record({ entity: 'INSCRIPCION', entityId: solicitud.inscripcionId, action: 'BECA_APROBADA', detail: { ...decision, becaId }, userId: actor.id });
    });
    return this.notifyResolution(await this.get(id));
  }

  async reject(actor: CurrentUser, id: number, motivo: string): Promise<SolicitudBeca> {
    const solicitud = await this.get(id);
    if (solicitud.estado !== 'PENDIENTE') throw new ConflictException(`La solicitud ya está ${solicitud.estado}`);
    await this.transactions.run(async () => {
      if (!(await this.repository.reject(id, motivo, actor.id, this.clock.now()))) {
        throw new ConflictException('La solicitud ya fue resuelta por otra persona');
      }
      await this.inscripciones.restartReservation(solicitud.inscripcionId);
      await this.history.record({ entity: 'INSCRIPCION', entityId: solicitud.inscripcionId, action: 'BECA_RECHAZADA', detail: { motivo }, userId: actor.id });
    });
    return this.notifyResolution(await this.get(id));
  }

  private async resolveDecision(input: ApproveInput): Promise<{ decision: BecaDecision; becaId: number | null }> {
    let porcentaje = input.porcentaje ?? null;
    let monto = input.monto ?? null;
    let becaId: number | null = null;
    if (input.becaId !== undefined) {
      if (porcentaje !== null || monto !== null) throw new BadRequestException('Elegí una beca del catálogo o indicá el descuento, no ambos');
      const preset = await this.catalogos.get('becas', input.becaId);
      if (!preset.activo) throw new BadRequestException('La beca elegida está inactiva');
      becaId = input.becaId;
      porcentaje = (preset.porcentaje as number | null) ?? null;
      monto = (preset.monto as number | null) ?? null;
    }
    const decision: BecaDecision = { porcentaje, monto, aplicaA: input.aplicaA ?? 'TODO' };
    assertValidBecaDecision(decision);
    return { decision, becaId };
  }

  private async notifyResolution(solicitud: SolicitudBeca): Promise<SolicitudBeca> {
    const alumno = await this.alumnos.findById(solicitud.alumnoId);
    if (alumno?.email) {
      const inscripcion: Inscripcion = await this.inscripciones.get(solicitud.inscripcionId);
      const sinPago = solicitud.estado === 'APROBADA' && inscripcion.estado === 'CONFIRMADA';
      await this.email.send(buildBecaResueltaEmail(solicitud, `${this.baseUrl()}/alumno/pagos`, alumno.email, sinPago));
    }
    return solicitud;
  }

  /** Emails configurados (`beca.emailsEvaluadores`) o, si no hay, los usuarios activos Administrador y Supervisor. */
  private async evaluatorEmails(): Promise<string[]> {
    const configured = (await this.settings.text('beca.emailsEvaluadores', ''))
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean);
    if (configured.length > 0) return configured;
    const staff = await this.users.listActiveByRoles(['ADMINISTRADOR', 'SUPERVISOR']);
    return [...new Set(staff.map((user) => user.email).filter((email): email is string => Boolean(email)))];
  }

  private baseUrl(): string {
    return this.config.get('APP_PUBLIC_URL', { infer: true }).replace(/\/$/, '');
  }
}
