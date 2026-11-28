import { Injectable } from '@nestjs/common';
import { toDbDateTime, toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import type { InscripcionEstado } from './inscripcion.domain.js';
import {
  type ComponenteEstado,
  type Cuota,
  type Inscripcion,
  type InscripcionComponente,
  type InscripcionFilter,
  InscripcionesRepository,
  type NewCuota,
  type Promoted,
  SeatError,
  type SeatAssignment,
  type SolicitudBecaResumen,
} from './inscripciones.repository.js';
import type { BecaDecision } from '../propuestas/arancel.domain.js';

type Row = Record<string, unknown>;

@Injectable()
export class KnexInscripcionesRepository extends InscripcionesRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async assignSeat(args: Parameters<InscripcionesRepository['assignSeat']>[0]): Promise<SeatAssignment> {
    const row = await this.callProcedure(
      'CALL SP_ASIGNAR_LUGAR(?, ?, ?, ?, ?, ?)',
      [
        args.edicionId,
        args.alumnoId,
        args.becaId,
        args.allowWaitlist ? 1 : 0,
        args.confirmDirectly ? 1 : 0,
        args.reservaVence ? toDbDateTime(args.reservaVence) : null,
      ],
    );
    return { id: row!.cdInscripcion as number, estado: row!.dsEstado as InscripcionEstado, ordenEspera: (row!.nuOrdenEspera as number | null) ?? null };
  }

  async promoteNext(edicionId: number, reservaVence: Date | null): Promise<Promoted | null> {
    const row = await this.callProcedure('CALL SP_PROMOVER_LISTA_ESPERA(?, ?)', [edicionId, reservaVence ? toDbDateTime(reservaVence) : null]);
    return row ? { id: row.cdInscripcion as number, alumnoId: row.cdAlumno as number, becaId: (row.cdBeca as number | null) ?? null } : null;
  }

  async findById(id: number): Promise<Inscripcion | null> {
    const row = await this.baseQuery().where('i.cdInscripcion', id).first();
    return row ? toInscripcion(row) : null;
  }

  async list(filter: InscripcionFilter): Promise<Inscripcion[]> {
    const query = this.baseQuery().orderBy('i.cdInscripcion', 'desc');
    if (filter.alumnoId) query.where('i.cdAlumno', filter.alumnoId);
    if (filter.edicionId) query.where('i.cdEdicion', filter.edicionId);
    if (filter.propuestaId) query.where('e.cdPropuesta', filter.propuestaId);
    if (filter.estados && filter.estados.length > 0) query.whereIn('i.dsEstado', [...filter.estados]);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('a.dsNombre', 'like', term)
          .orWhere('a.dsApellido', 'like', term)
          .orWhere('a.dsDni', 'like', term)
          .orWhere('p.dsPropuesta', 'like', term)
          .orWhere('e.dsEdicion', 'like', term),
      );
    }
    return (await query).map(toInscripcion);
  }

  async markCancelled(id: number, motivo: string, at: Date): Promise<void> {
    await this.connection.current()('TD_INSCRIPCIONES').where({ cdInscripcion: id }).update({
      dsEstado: 'CANCELADA',
      nuOrdenEspera: null,
      snCursadaHabilitada: 0,
      feReservaVence: null,
      dsMotivoCierre: motivo,
      feCierre: toDbDateTime(at),
    });
  }

  async markClosed(id: number, estado: 'FINALIZADA' | 'INCOMPLETA', motivo: string | null, at: Date): Promise<void> {
    await this.connection.current()('TD_INSCRIPCIONES').where({ cdInscripcion: id }).update({
      dsEstado: estado,
      snCursadaHabilitada: 0,
      dsMotivoCierre: motivo,
      feCierre: toDbDateTime(at),
    });
  }

  async markConfirmed(id: number, at: Date): Promise<void> {
    await this.connection.current()('TD_INSCRIPCIONES').where({ cdInscripcion: id }).update({
      dsEstado: 'CONFIRMADA',
      feReservaVence: null,
      feConfirmacion: toDbDateTime(at),
    });
  }

  async setCursadaHabilitada(id: number, habilitada: boolean): Promise<void> {
    await this.connection.current()('TD_INSCRIPCIONES').where({ cdInscripcion: id }).update({ snCursadaHabilitada: habilitada ? 1 : 0 });
  }

  async insertCuotas(inscripcionId: number, cuotas: NewCuota[]): Promise<void> {
    if (cuotas.length === 0) return;
    await this.connection.current()('TD_CUOTAS').insert(
      cuotas.map((cuota) => ({
        cdInscripcion: inscripcionId,
        nuCuota: cuota.numero,
        dsConcepto: cuota.concepto,
        nuImporte: cuota.importe,
        nuImporteOriginal: cuota.importeOriginal ?? null,
        feVencimiento: cuota.vencimiento,
      })),
    );
  }

  async listCuotas(inscripcionId: number): Promise<Cuota[]> {
    const rows = await this.connection.current()('TD_CUOTAS').where({ cdInscripcion: inscripcionId }).orderBy('feVencimiento').orderBy('nuCuota');
    return rows.map(toCuota);
  }

  async findCuota(id: number): Promise<Cuota | null> {
    const row = await this.connection.current()('TD_CUOTAS').where({ cdCuota: id }).first();
    return row ? toCuota(row) : null;
  }

  async markCuotaPagada(id: number): Promise<void> {
    await this.connection.current()('TD_CUOTAS').where({ cdCuota: id }).update({ dsEstado: 'PAGADA' });
  }

  async annulPendingCuotas(inscripcionId: number): Promise<void> {
    await this.connection.current()('TD_CUOTAS').where({ cdInscripcion: inscripcionId, dsEstado: 'PENDIENTE' }).update({ dsEstado: 'ANULADA' });
  }

  async discountCuota(id: number, importe: number): Promise<void> {
    const db = this.connection.current();
    await db('TD_CUOTAS')
      .where({ cdCuota: id, dsEstado: 'PENDIENTE' })
      .update({
        nuImporteOriginal: db.raw('COALESCE(nuImporteOriginal, nuImporte)'),
        nuImporte: importe,
        dsEstado: importe <= 0 ? 'ANULADA' : 'PENDIENTE',
      });
  }

  async approvedScholarship(inscripcionId: number): Promise<BecaDecision | null> {
    const row = await this.connection.current()('TD_SOLICITUDES_BECA').where({ cdInscripcion: inscripcionId, dsEstado: 'APROBADA' }).first();
    if (!row) return null;
    return {
      porcentaje: row.nuPorcentaje === null ? null : Number(row.nuPorcentaje),
      monto: row.nuMonto === null ? null : Number(row.nuMonto),
      aplicaA: row.dsAplicaA as BecaDecision['aplicaA'],
    };
  }

  async restartReservation(id: number, reservaVence: Date | null): Promise<void> {
    await this.connection
      .current()('TD_INSCRIPCIONES')
      .where({ cdInscripcion: id, dsEstado: 'PENDIENTE_PAGO' })
      .update({ feReservaVence: reservaVence ? toDbDateTime(reservaVence) : null });
  }

  async cancelPendingScholarship(inscripcionId: number): Promise<void> {
    await this.connection.current()('TD_SOLICITUDES_BECA').where({ cdInscripcion: inscripcionId, dsEstado: 'PENDIENTE' }).update({ dsEstado: 'CANCELADA' });
  }

  async expiredReservations(now: Date): Promise<number[]> {
    const rows = await this.connection
      .current()('TD_INSCRIPCIONES as i')
      .where('i.dsEstado', 'PENDIENTE_PAGO')
      .where('i.feReservaVence', '<=', toDbDateTime(now))
      .whereNotExists(
        this.connection.current()('TD_PAGOS as p').whereRaw('p.cdInscripcion = i.cdInscripcion').where('p.dsEstado', 'PENDIENTE').select(this.connection.current().raw('1')),
      )
      // Con una beca en evaluación la vacante queda reservada hasta que se resuelva.
      .whereNotExists(
        this.connection.current()('TD_SOLICITUDES_BECA as sb').whereRaw('sb.cdInscripcion = i.cdInscripcion').where('sb.dsEstado', 'PENDIENTE').select(this.connection.current().raw('1')),
      )
      .select('i.cdInscripcion');
    return rows.map((row) => row.cdInscripcion as number);
  }

  async confirmedWithPendingCuotas(): Promise<number[]> {
    const rows = await this.connection
      .current()('TD_INSCRIPCIONES as i')
      .where('i.dsEstado', 'CONFIRMADA')
      .whereExists(
        this.connection.current()('TD_CUOTAS as c').whereRaw('c.cdInscripcion = i.cdInscripcion').where('c.dsEstado', 'PENDIENTE').select(this.connection.current().raw('1')),
      )
      .select('i.cdInscripcion');
    return rows.map((row) => row.cdInscripcion as number);
  }

  async editionsWithWaitlist(): Promise<number[]> {
    const rows = await this.connection.current()('TD_INSCRIPCIONES').where({ dsEstado: 'LISTA_ESPERA' }).distinct('cdEdicion');
    return rows.map((row) => row.cdEdicion as number);
  }

  async assignComponent(inscripcionId: number, ofertaId: number, allowWaitlist: boolean) {
    const row = await this.callProcedure('CALL SP_ASIGNAR_LUGAR_COMPONENTE(?, ?, ?)', [inscripcionId, ofertaId, allowWaitlist ? 1 : 0]);
    return {
      id: row!.cdInscripcionComponente as number,
      estado: row!.dsEstado as ComponenteEstado,
      ordenEspera: (row!.nuOrdenEspera as number | null) ?? null,
    };
  }

  async promoteNextComponent(ofertaId: number): Promise<{ id: number; inscripcionId: number } | null> {
    const row = await this.callProcedure('CALL SP_PROMOVER_LISTA_ESPERA_COMPONENTE(?)', [ofertaId]);
    return row ? { id: row.cdInscripcionComponente as number, inscripcionId: row.cdInscripcion as number } : null;
  }

  async listComponentes(inscripcionId: number): Promise<InscripcionComponente[]> {
    const rows = await this.componentesQuery().where('ic.cdInscripcion', inscripcionId).orderBy('c.nuOrden');
    return rows.map(toComponente);
  }

  async findComponente(id: number): Promise<InscripcionComponente | null> {
    const row = await this.componentesQuery().where('ic.cdInscripcionComponente', id).first();
    return row ? toComponente(row) : null;
  }

  async setComponenteEstado(id: number, estado: ComponenteEstado): Promise<void> {
    await this.connection
      .current()('TD_INSCRIPCIONES_COMPONENTES')
      .where({ cdInscripcionComponente: id })
      .update({ dsEstado: estado, ...(estado === 'CANCELADA' ? { nuOrdenEspera: null } : {}) });
  }

  async ofertasWithWaitlist(): Promise<number[]> {
    const rows = await this.connection.current()('TD_INSCRIPCIONES_COMPONENTES').where({ dsEstado: 'LISTA_ESPERA' }).distinct('cdEdicionComponente');
    return rows.map((row) => row.cdEdicionComponente as number);
  }

  /** Ejecuta un `CALL` y devuelve la primera fila del primer result set (o null si no hubo). */
  private async callProcedure(sql: string, bindings: unknown[]): Promise<Row | null> {
    try {
      const [result] = (await this.connection.current().raw(sql, bindings as never[])) as unknown as [unknown];
      const resultSets = result as unknown;
      if (Array.isArray(resultSets) && Array.isArray(resultSets[0])) return (resultSets[0][0] as Row | undefined) ?? null;
      return null;
    } catch (error) {
      const message = (error as { sqlMessage?: string; code?: string }).sqlMessage;
      if ((error as { code?: string }).code === 'ER_SIGNAL_EXCEPTION' && message) throw new SeatError(message);
      throw error;
    }
  }

  private baseQuery() {
    return this.connection
      .current()('TD_INSCRIPCIONES as i')
      .join('TD_ALUMNOS as a', 'a.cdAlumno', 'i.cdAlumno')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'i.cdEdicion')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .join('TD_TIPOS_PROPUESTA as t', 't.cdTipoPropuesta', 'p.cdTipoPropuesta')
      .leftJoin('TD_BECAS as b', 'b.cdBeca', 'i.cdBeca')
      .leftJoin('TD_SOLICITUDES_BECA as sb', 'sb.cdInscripcion', 'i.cdInscripcion')
      .select(
        'i.*',
        'a.dsNombre',
        'a.dsApellido',
        'a.dsDni',
        'e.dsEdicion',
        'e.feInicio',
        'e.feFin',
        'e.cdPropuesta',
        'p.dsPropuesta',
        'p.dsModoInscripcion',
        'p.snRequiereAsistencia',
        't.dsTipoPropuesta',
        'b.dsBeca',
        'sb.cdSolicitudBeca',
        'sb.dsEstado as dsEstadoSolicitudBeca',
        'sb.nuPorcentaje as nuBecaPorcentaje',
        'sb.nuMonto as nuBecaMonto',
        'sb.dsAplicaA as dsBecaAplicaA',
        'sb.dsMotivo as dsBecaMotivo',
      );
  }

  private componentesQuery() {
    return this.connection
      .current()('TD_INSCRIPCIONES_COMPONENTES as ic')
      .join('TD_EDICIONES_COMPONENTES as ec', 'ec.cdEdicionComponente', 'ic.cdEdicionComponente')
      .join('TD_COMPONENTES as c', 'c.cdComponente', 'ec.cdComponente')
      .select('ic.*', 'ec.cdComponente', 'c.dsComponente');
  }
}

function toInscripcion(row: Row): Inscripcion {
  return {
    id: row.cdInscripcion as number,
    alumnoId: row.cdAlumno as number,
    alumno: `${row.dsApellido as string}, ${row.dsNombre as string}`,
    alumnoDni: row.dsDni as string,
    edicionId: row.cdEdicion as number,
    edicion: row.dsEdicion as string,
    edicionInicio: row.feInicio as string,
    edicionFin: row.feFin as string,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    tipo: row.dsTipoPropuesta as string,
    modoInscripcion: row.dsModoInscripcion as Inscripcion['modoInscripcion'],
    requiereAsistencia: row.snRequiereAsistencia === 1,
    estado: row.dsEstado as InscripcionEstado,
    ordenEspera: (row.nuOrdenEspera as number | null) ?? null,
    inscripcionAt: toIso(row.feInscripcion as string)!,
    reservaVence: toIso(row.feReservaVence as string | null),
    cursadaHabilitada: row.snCursadaHabilitada === 1,
    confirmacionAt: toIso(row.feConfirmacion as string | null),
    cierreAt: toIso(row.feCierre as string | null),
    motivoCierre: (row.dsMotivoCierre as string | null) ?? null,
    becaId: (row.cdBeca as number | null) ?? null,
    beca: (row.dsBeca as string | null) ?? null,
    solicitudBeca:
      row.cdSolicitudBeca === null || row.cdSolicitudBeca === undefined
        ? null
        : {
            id: row.cdSolicitudBeca as number,
            estado: row.dsEstadoSolicitudBeca as SolicitudBecaResumen['estado'],
            porcentaje: row.nuBecaPorcentaje === null ? null : Number(row.nuBecaPorcentaje),
            monto: row.nuBecaMonto === null ? null : Number(row.nuBecaMonto),
            aplicaA: (row.dsBecaAplicaA as SolicitudBecaResumen['aplicaA']) ?? null,
            motivo: (row.dsBecaMotivo as string | null) ?? null,
          },
  };
}

function toCuota(row: Row): Cuota {
  return {
    id: row.cdCuota as number,
    inscripcionId: row.cdInscripcion as number,
    numero: row.nuCuota as number,
    concepto: row.dsConcepto as string,
    importe: row.nuImporte as number,
    vencimiento: row.feVencimiento as string,
    estado: row.dsEstado as Cuota['estado'],
    importeOriginal: row.nuImporteOriginal === null || row.nuImporteOriginal === undefined ? null : Number(row.nuImporteOriginal),
  };
}

function toComponente(row: Row): InscripcionComponente {
  return {
    id: row.cdInscripcionComponente as number,
    inscripcionId: row.cdInscripcion as number,
    ofertaId: row.cdEdicionComponente as number,
    componenteId: row.cdComponente as number,
    componente: row.dsComponente as string,
    estado: row.dsEstado as ComponenteEstado,
    ordenEspera: (row.nuOrdenEspera as number | null) ?? null,
  };
}
