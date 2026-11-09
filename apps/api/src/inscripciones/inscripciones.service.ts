import { BadRequestException, ConflictException, Injectable, NotFoundException, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { AlumnosRepository } from '../alumnos/alumnos.repository.js';
import { CatalogosService } from '../catalogos/catalogos.service.js';
import { Clock, todayInArgentina } from '../common/clock.js';
import { Transactions } from '../database/transactions.js';
import { EdicionHooks } from '../ediciones/edicion-hooks.js';
import { acceptsEnrollment } from '../ediciones/edicion.domain.js';
import type { Edicion } from '../ediciones/ediciones.repository.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { History } from '../history/history.js';
import { buildPaymentPlan } from '../propuestas/arancel.domain.js';
import { PropuestasService } from '../propuestas/propuestas.service.js';
import { SettingsService } from '../settings/settings.service.js';
import {
  type CuotaCondicion,
  LIVE_STATES,
  SEAT_STATES,
  cuotaCondicion,
  isCursadaHabilitada,
  reservationExpiry,
  shouldConfirm,
} from './inscripcion.domain.js';
import {
  type ComponenteEstado,
  type Cuota,
  type Inscripcion,
  type InscripcionComponente,
  type InscripcionFilter,
  InscripcionesRepository,
  SeatError,
} from './inscripciones.repository.js';

export type CuotaView = Cuota & { condicion: CuotaCondicion };

export type Trayectoria = {
  activas: Inscripcion[];
  enEspera: Inscripcion[];
  finalizadas: Inscripcion[];
  incompletas: Inscripcion[];
  canceladas: Inscripcion[];
};

const SWEEP_INTERVAL_MS = 10 * 60_000;

@Injectable()
export class InscripcionesService implements OnModuleInit, OnApplicationShutdown {
  private sweepTimer: NodeJS.Timeout | undefined;

  constructor(
    private readonly repository: InscripcionesRepository,
    private readonly ediciones: EdicionesService,
    private readonly propuestas: PropuestasService,
    private readonly alumnos: AlumnosRepository,
    private readonly catalogos: CatalogosService,
    private readonly settings: SettingsService,
    private readonly history: History,
    private readonly transactions: Transactions,
    private readonly clock: Clock,
    private readonly hooks: EdicionHooks,
  ) {}

  onModuleInit(): void {
    this.hooks.onCupoChanged((edicionId) => this.fillSeats(edicionId));
    this.hooks.onOfertaCupoChanged((ofertaId) => this.fillComponentSeats(ofertaId));
    this.hooks.onCancelada((edicionId) => this.cancelAllOf(edicionId));
    if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
      this.sweepTimer = setInterval(() => void this.sweep().catch(() => undefined), SWEEP_INTERVAL_MS);
      this.sweepTimer.unref();
    }
  }

  onApplicationShutdown(): void {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  list(filter: InscripcionFilter): Promise<Inscripcion[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Inscripcion> {
    const inscripcion = await this.repository.findById(id);
    if (!inscripcion) throw new NotFoundException('Inscripción inexistente');
    return inscripcion;
  }

  async trayectoria(alumnoId: number): Promise<Trayectoria> {
    const all = await this.repository.list({ alumnoId });
    const by = (...estados: string[]) => all.filter((item) => estados.includes(item.estado));
    return {
      activas: by('PENDIENTE_PAGO', 'CONFIRMADA'),
      enEspera: by('LISTA_ESPERA'),
      finalizadas: by('FINALIZADA'),
      incompletas: by('INCOMPLETA'),
      canceladas: by('CANCELADA'),
    };
  }

  async cuotas(inscripcionId: number): Promise<CuotaView[]> {
    await this.get(inscripcionId);
    const today = todayInArgentina(this.clock);
    const tolerance = await this.settings.number('pago.toleranciaDias', 5);
    return (await this.repository.listCuotas(inscripcionId)).map((cuota) => ({
      ...cuota,
      condicion: cuotaCondicion(cuota, today, tolerance),
    }));
  }

  /**
   * Inscribe al alumno a una edición. Con cupo toma un lugar (reserva si hay arancel, confirmada si es
   * gratuita); sin cupo entra a la lista de espera. La concurrencia la resuelve `SP_ASIGNAR_LUGAR`.
   */
  async enroll(input: { alumnoId: number; edicionId: number; becaId: number | null }, actorUserId: number | null): Promise<Inscripcion> {
    await this.releaseExpiredReservations();
    const edicion = await this.ediciones.get(input.edicionId);
    if (!acceptsEnrollment(edicion, todayInArgentina(this.clock))) {
      throw new BadRequestException('La inscripción a esta edición no está abierta');
    }
    if (!(await this.alumnos.findById(input.alumnoId))) throw new NotFoundException('Alumno inexistente');
    if (input.becaId !== null) await this.assertBecaActiva(input.becaId);

    const plan = await this.planFor(edicion, input.becaId);
    const now = this.clock.now();
    const reserveDays = await this.settings.number('cupo.reservaDias', 3);

    const seat = await this.transactions
      .run(async () => {
        const assigned = await this.repository.assignSeat({
          edicionId: edicion.id,
          alumnoId: input.alumnoId,
          becaId: input.becaId,
          allowWaitlist: edicion.listaEspera,
          confirmDirectly: plan.length === 0,
          reservaVence: reservationExpiry(now, reserveDays),
        });
        if (assigned.estado !== 'LISTA_ESPERA') await this.repository.insertCuotas(assigned.id, plan);
        await this.history.record({
          entity: 'INSCRIPCION',
          entityId: assigned.id,
          action: assigned.estado === 'LISTA_ESPERA' ? 'EN_LISTA_DE_ESPERA' : 'INSCRIPTO',
          detail: { estado: assigned.estado, ordenEspera: assigned.ordenEspera },
          userId: actorUserId,
        });
        return assigned;
      })
      .catch((error: unknown) => {
        throw translateSeatError(error);
      });

    if (seat.estado === 'LISTA_ESPERA') await this.fillSeats(edicion.id);
    return this.get(seat.id);
  }

  async cancel(id: number, motivo: string, actorUserId: number | null): Promise<Inscripcion> {
    const inscripcion = await this.get(id);
    if (!LIVE_STATES.includes(inscripcion.estado)) {
      throw new BadRequestException(`Una inscripción ${inscripcion.estado} no se puede cancelar`);
    }
    const heldSeat = SEAT_STATES.includes(inscripcion.estado);
    const releasedOfertas = await this.transactions.run(async () => {
      await this.repository.markCancelled(id, motivo, this.clock.now());
      await this.repository.annulPendingCuotas(id);
      const released = await this.cancelComponentSelections(id);
      await this.history.record({ entity: 'INSCRIPCION', entityId: id, action: 'CANCELADA', detail: { motivo }, userId: actorUserId });
      return released;
    });
    if (heldSeat) await this.fillSeats(inscripcion.edicionId);
    for (const ofertaId of releasedOfertas) await this.fillComponentSeats(ofertaId);
    return this.get(id);
  }

  /** Cierra una cursada confirmada: finalizada (trayectoria completa) o incompleta (abandono). */
  async close(id: number, estado: 'FINALIZADA' | 'INCOMPLETA', motivo: string | null, actorUserId: number | null): Promise<Inscripcion> {
    const inscripcion = await this.get(id);
    if (inscripcion.estado !== 'CONFIRMADA') throw new BadRequestException('Solo se puede cerrar una inscripción confirmada');
    await this.transactions.run(async () => {
      await this.repository.markClosed(id, estado, motivo, this.clock.now());
      await this.history.record({ entity: 'INSCRIPCION', entityId: id, action: estado, detail: { motivo }, userId: actorUserId });
    });
    if (estado === 'INCOMPLETA') await this.fillSeats(inscripcion.edicionId);
    return this.get(id);
  }

  /**
   * Lo invoca Pagos al aprobar un pago (dentro de su transacción): marca la cuota, confirma la inscripción
   * si ya se pagó su primera partida y recalcula el acceso a la cursada.
   */
  async applyApprovedPayment(inscripcionId: number, cuotaId: number | null, actorUserId: number | null): Promise<void> {
    const inscripcion = await this.get(inscripcionId);
    if (!['PENDIENTE_PAGO', 'CONFIRMADA'].includes(inscripcion.estado)) {
      throw new ConflictException(`La inscripción está ${inscripcion.estado} y no admite pagos`);
    }
    const cuotas = await this.repository.listCuotas(inscripcionId);
    const target = cuotaId !== null ? cuotas.find((cuota) => cuota.id === cuotaId) : cuotas.find((cuota) => cuota.estado === 'PENDIENTE');
    if (cuotaId !== null && !target) throw new BadRequestException('La cuota no pertenece a la inscripción');
    if (target && target.estado === 'PENDIENTE') await this.repository.markCuotaPagada(target.id);

    const updated = await this.repository.listCuotas(inscripcionId);
    if (inscripcion.estado === 'PENDIENTE_PAGO' && shouldConfirm(updated)) {
      await this.repository.markConfirmed(inscripcionId, this.clock.now());
      await this.history.record({ entity: 'INSCRIPCION', entityId: inscripcionId, action: 'CONFIRMADA', detail: { motivo: 'Pago aprobado' }, userId: actorUserId });
    }
    await this.refreshAccess(inscripcionId);
  }

  /** Recalcula si la cursada está habilitada según estado y tolerancia de las cuotas. */
  async refreshAccess(inscripcionId: number): Promise<void> {
    const inscripcion = await this.get(inscripcionId);
    const cuotas = await this.repository.listCuotas(inscripcionId);
    const tolerance = await this.settings.number('pago.toleranciaDias', 5);
    const enabled = isCursadaHabilitada(inscripcion.estado, cuotas, todayInArgentina(this.clock), tolerance);
    if (enabled === inscripcion.cursadaHabilitada) return;
    await this.repository.setCursadaHabilitada(inscripcionId, enabled);
    await this.history.record({
      entity: 'INSCRIPCION',
      entityId: inscripcionId,
      action: enabled ? 'CURSADA_HABILITADA' : 'CURSADA_DESHABILITADA',
      detail: { motivo: enabled ? 'Cuotas al día' : 'Cuota vencida fuera de la tolerancia' },
      userId: null,
    });
  }

  /** Barrido periódico: libera reservas vencidas y aplica la tolerancia de pago de las cuotas. */
  async sweep(): Promise<{ reservasLiberadas: number; accesosRevisados: number }> {
    const reservasLiberadas = await this.releaseExpiredReservations();
    const ids = await this.repository.confirmedWithPendingCuotas();
    for (const id of ids) await this.refreshAccess(id);
    return { reservasLiberadas, accesosRevisados: ids.length };
  }

  async releaseExpiredReservations(): Promise<number> {
    const ids = await this.repository.expiredReservations(this.clock.now());
    for (const id of ids) await this.cancel(id, 'Reserva vencida sin pago', null);
    return ids.length;
  }

  /** Pasa a los primeros de la lista de espera mientras haya lugares libres, respetando el orden de llegada. */
  async fillSeats(edicionId: number): Promise<void> {
    const edicion = await this.ediciones.get(edicionId);
    if (!['ABIERTA', 'EN_CURSO'].includes(edicion.estado)) return;
    const reserveDays = await this.settings.number('cupo.reservaDias', 3);
    for (;;) {
      const promoted = await this.transactions.run(async () => {
        const next = await this.repository.promoteNext(edicionId, reservationExpiry(this.clock.now(), reserveDays));
        if (!next) return null;
        await this.finishPromotion(edicion, next.id, next.becaId);
        return next;
      });
      if (!promoted) return;
    }
  }

  async fillComponentSeats(ofertaId: number): Promise<void> {
    for (;;) {
      const promoted = await this.transactions.run(async () => {
        const next = await this.repository.promoteNextComponent(ofertaId);
        if (next) {
          await this.history.record({ entity: 'INSCRIPCION', entityId: next.inscripcionId, action: 'COMPONENTE_PROMOVIDO', detail: { ofertaId }, userId: null });
        }
        return next;
      });
      if (!promoted) return;
    }
  }

  listComponentes(inscripcionId: number): Promise<InscripcionComponente[]> {
    return this.repository.listComponentes(inscripcionId);
  }

  /** Inscripción flexible: el alumno elige un curso de la edición, sujeto a su propio cupo y lista de espera. */
  async selectComponent(inscripcionId: number, ofertaId: number, actorUserId: number | null): Promise<InscripcionComponente[]> {
    const inscripcion = await this.get(inscripcionId);
    if (inscripcion.modoInscripcion !== 'FLEXIBLE') throw new BadRequestException('Esta propuesta no admite elegir componentes');
    if (!['PENDIENTE_PAGO', 'CONFIRMADA'].includes(inscripcion.estado)) {
      throw new BadRequestException('Solo se eligen componentes con la inscripción vigente');
    }
    const oferta = await this.ediciones.getOferta(ofertaId);
    if (oferta.edicionId !== inscripcion.edicionId || !oferta.activo) throw new BadRequestException('El componente no está disponible en esta edición');

    await this.transactions
      .run(async () => {
        const assigned = await this.repository.assignComponent(inscripcionId, ofertaId, oferta.listaEspera);
        await this.history.record({
          entity: 'INSCRIPCION',
          entityId: inscripcionId,
          action: assigned.estado === 'LISTA_ESPERA' ? 'COMPONENTE_EN_ESPERA' : 'COMPONENTE_ELEGIDO',
          detail: { ofertaId, componente: oferta.componente },
          userId: actorUserId,
        });
      })
      .catch((error: unknown) => {
        throw translateSeatError(error);
      });
    await this.fillComponentSeats(ofertaId);
    return this.repository.listComponentes(inscripcionId);
  }

  async unselectComponent(inscripcionId: number, componenteId: number, actorUserId: number | null): Promise<InscripcionComponente[]> {
    const selection = await this.getSelection(inscripcionId, componenteId);
    if (!['CONFIRMADA', 'LISTA_ESPERA'].includes(selection.estado)) throw new BadRequestException(`La elección está ${selection.estado}`);
    await this.transactions.run(async () => {
      await this.repository.setComponenteEstado(selection.id, 'CANCELADA');
      await this.history.record({ entity: 'INSCRIPCION', entityId: inscripcionId, action: 'COMPONENTE_CANCELADO', detail: { ofertaId: selection.ofertaId }, userId: actorUserId });
    });
    if (selection.estado === 'CONFIRMADA') await this.fillComponentSeats(selection.ofertaId);
    return this.repository.listComponentes(inscripcionId);
  }

  /** Resultado del componente (alimenta la trayectoria): aprobado o incompleto. */
  async setComponentResult(inscripcionId: number, componenteId: number, estado: 'APROBADA' | 'INCOMPLETA', actorUserId: number | null): Promise<InscripcionComponente[]> {
    const selection = await this.getSelection(inscripcionId, componenteId);
    if (selection.estado !== 'CONFIRMADA') throw new BadRequestException('Solo se califica un componente en curso');
    await this.transactions.run(async () => {
      await this.repository.setComponenteEstado(selection.id, estado);
      await this.history.record({ entity: 'INSCRIPCION', entityId: inscripcionId, action: `COMPONENTE_${estado}`, detail: { ofertaId: selection.ofertaId }, userId: actorUserId });
    });
    return this.repository.listComponentes(inscripcionId);
  }

  private async getSelection(inscripcionId: number, selectionId: number): Promise<InscripcionComponente> {
    const selection = await this.repository.findComponente(selectionId);
    if (!selection || selection.inscripcionId !== inscripcionId) throw new NotFoundException('Elección de componente inexistente');
    return selection;
  }

  private async cancelComponentSelections(inscripcionId: number): Promise<number[]> {
    const released: number[] = [];
    for (const selection of await this.repository.listComponentes(inscripcionId)) {
      if (!['CONFIRMADA', 'LISTA_ESPERA'].includes(selection.estado)) continue;
      await this.repository.setComponenteEstado(selection.id, 'CANCELADA' satisfies ComponenteEstado);
      if (selection.estado === 'CONFIRMADA') released.push(selection.ofertaId);
    }
    return released;
  }

  private async cancelAllOf(edicionId: number): Promise<void> {
    const live = await this.repository.list({ edicionId, estados: LIVE_STATES });
    for (const inscripcion of live) {
      await this.transactions.run(async () => {
        await this.repository.markCancelled(inscripcion.id, 'Edición cancelada', this.clock.now());
        await this.repository.annulPendingCuotas(inscripcion.id);
        await this.cancelComponentSelections(inscripcion.id);
        await this.history.record({ entity: 'INSCRIPCION', entityId: inscripcion.id, action: 'CANCELADA', detail: { motivo: 'Edición cancelada' }, userId: null });
      });
    }
  }

  /** Tras promover desde la lista de espera: arma el plan de pagos o confirma si no hay nada que pagar. */
  private async finishPromotion(edicion: Edicion, inscripcionId: number, becaId: number | null): Promise<void> {
    const plan = await this.planFor(edicion, becaId);
    await this.repository.insertCuotas(inscripcionId, plan);
    if (plan.length === 0) await this.repository.markConfirmed(inscripcionId, this.clock.now());
    await this.history.record({
      entity: 'INSCRIPCION',
      entityId: inscripcionId,
      action: 'PROMOVIDA_DESDE_LISTA_DE_ESPERA',
      detail: { confirmadaDirecto: plan.length === 0 },
      userId: null,
    });
    if (plan.length === 0) await this.repository.setCursadaHabilitada(inscripcionId, true);
  }

  private async planFor(edicion: Edicion, becaId: number | null) {
    const arancel = await this.propuestas.effectiveArancel(edicion.propuestaId, edicion.id);
    const beca = becaId === null ? null : await this.catalogos.get('becas', becaId);
    return buildPaymentPlan(
      arancel,
      beca ? { porcentaje: beca.porcentaje as number | null, monto: beca.monto as number | null } : null,
      todayInArgentina(this.clock),
      edicion.inicio,
    );
  }

  private async assertBecaActiva(becaId: number): Promise<void> {
    const beca = await this.catalogos.get('becas', becaId);
    if (!beca.activo) throw new BadRequestException('La beca está inactiva');
  }
}

function translateSeatError(error: unknown): Error {
  if (!(error instanceof SeatError)) return error as Error;
  switch (error.code) {
    case 'ALUMNO_YA_INSCRIPTO':
      return new ConflictException('El alumno ya tiene una inscripción vigente en esta edición');
    case 'SIN_CUPO':
      return new ConflictException('No hay cupo disponible y la lista de espera no está habilitada');
    case 'COMPONENTE_YA_ELEGIDO':
      return new ConflictException('Ya elegiste este componente');
    case 'COMPONENTE_NO_DISPONIBLE':
    case 'EDICION_INEXISTENTE':
      return new BadRequestException('La edición o el componente no están disponibles');
    default:
      return error;
  }
}
