import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AlumnosService } from '../alumnos/alumnos.service.js';
import { AuthService, type LoginResult } from '../auth/auth.service.js';
import { Clock, todayInArgentina } from '../common/clock.js';
import { acceptsEnrollment } from '../ediciones/edicion.domain.js';
import type { Clase, Edicion, Oferta } from '../ediciones/ediciones.repository.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { LIVE_STATES } from '../inscripciones/inscripcion.domain.js';
import type { Inscripcion, InscripcionComponente } from '../inscripciones/inscripciones.repository.js';
import { type CuotaView, InscripcionesService } from '../inscripciones/inscripciones.service.js';
import type { ArancelRecord, Propuesta } from '../propuestas/propuestas.repository.js';
import { PropuestasService } from '../propuestas/propuestas.service.js';
import type { CurrentUser } from '../users/current-user.js';

export type AccionDisponible = 'INSCRIBIRME' | 'LISTA_ESPERA' | 'SIN_CUPO' | 'YA_INSCRIPTO';

export type PropuestaDisponible = {
  edicionId: number;
  edicion: string;
  propuestaId: number;
  codigo: string;
  propuesta: string;
  descripcion: string | null;
  tipo: string;
  duracion: string;
  modalidad: string;
  modoInscripcion: Edicion['modoInscripcion'];
  inicio: string;
  fin: string;
  inscripcionHasta: string;
  cupoMaximo: number;
  disponibles: number;
  enEspera: number;
  listaEspera: boolean;
  requisitos: string | null;
  arancel: Pick<ArancelRecord, 'tipo' | 'nombre' | 'importeMatricula' | 'importeUnico' | 'cantidadCuotas' | 'importeCuota'> | null;
  miInscripcion: { id: number; estado: Inscripcion['estado'] } | null;
  accion: AccionDisponible;
};

export type DetalleDisponible = PropuestaDisponible & { componentes: Oferta[]; clases: Clase[] };

export type MiInscripcion = Inscripcion & { cuotas: CuotaView[]; componentes: InscripcionComponente[] };

export type RegisterInput = { username: string; password: string; nombre: string; apellido: string; dni: string; email: string };

@Injectable()
export class AutogestionService {
  constructor(
    private readonly alumnos: AlumnosService,
    private readonly auth: AuthService,
    private readonly ediciones: EdicionesService,
    private readonly inscripciones: InscripcionesService,
    private readonly propuestas: PropuestasService,
    private readonly clock: Clock,
  ) {}

  /**
   * Auto-registro desde el login del portal de Alumnos: crea el usuario y un legajo básico sin inscripciones
   * (estado Inactivo hasta que se inscriba y su pago sea validado). La clave elegida respeta la política.
   */
  async register(input: RegisterInput): Promise<LoginResult> {
    await this.alumnos.createWithAccount({ ...input, mustChangePassword: false });
    return this.auth.login(input.username, input.password);
  }

  /** Propuestas con edición abierta (en fecha) y la acción que le corresponde a este alumno. */
  async disponibles(user: CurrentUser): Promise<PropuestaDisponible[]> {
    const alumnoId = this.alumnoOf(user);
    const today = todayInArgentina(this.clock);
    const open = (await this.ediciones.list({ estado: 'ABIERTA' })).filter((edicion) => acceptsEnrollment(edicion, today));
    const mine = await this.inscripciones.list({ alumnoId, estados: LIVE_STATES });
    const propuestas = new Map<number, Propuesta>();
    const result: PropuestaDisponible[] = [];
    for (const edicion of open) {
      if (!propuestas.has(edicion.propuestaId)) propuestas.set(edicion.propuestaId, await this.propuestas.get(edicion.propuestaId));
      const arancel = await this.propuestas.effectiveArancel(edicion.propuestaId, edicion.id);
      result.push(toDisponible(edicion, propuestas.get(edicion.propuestaId)!, arancel, mine.find((item) => item.edicionId === edicion.id) ?? null));
    }
    return result.sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  async detalle(user: CurrentUser, edicionId: number): Promise<DetalleDisponible> {
    const base = (await this.disponibles(user)).find((item) => item.edicionId === edicionId);
    if (!base) throw new NotFoundException('La edición no está disponible para inscripción');
    const [componentes, clases] = await Promise.all([this.ediciones.listOfertas(edicionId), this.ediciones.listClases(edicionId)]);
    return { ...base, componentes: componentes.filter((oferta) => oferta.activo), clases };
  }

  /** Circuito B: valida cupo y condiciones; si no hay cupo ofrece lista de espera (la decide el servicio de inscripciones). */
  async inscribirme(user: CurrentUser, edicionId: number): Promise<Inscripcion> {
    const alumno = await this.alumnos.ownLegajo(user);
    if (!alumno.perfilCompleto) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        code: 'PERFIL_INCOMPLETO',
        message: 'Completá tu legajo (perfil académico y laboral) antes de inscribirte',
      });
    }
    return this.inscripciones.enroll({ alumnoId: alumno.id, edicionId, becaId: null }, user.id);
  }

  async misInscripciones(user: CurrentUser): Promise<MiInscripcion[]> {
    const items = await this.inscripciones.list({ alumnoId: this.alumnoOf(user) });
    return Promise.all(items.map((item) => this.withDetail(item)));
  }

  async miInscripcion(user: CurrentUser, id: number): Promise<MiInscripcion> {
    return this.withDetail(await this.own(user, id));
  }

  async elegirComponente(user: CurrentUser, id: number, ofertaId: number): Promise<InscripcionComponente[]> {
    await this.own(user, id);
    return this.inscripciones.selectComponent(id, ofertaId, user.id);
  }

  async quitarComponente(user: CurrentUser, id: number, seleccionId: number): Promise<InscripcionComponente[]> {
    await this.own(user, id);
    return this.inscripciones.unselectComponent(id, seleccionId, user.id);
  }

  /** Próximas clases de las cursadas confirmadas y habilitadas del alumno. */
  async proximasClases(user: CurrentUser, limit: number): Promise<(Clase & { edicion: string; propuesta: string })[]> {
    const today = todayInArgentina(this.clock);
    const activas = (await this.inscripciones.list({ alumnoId: this.alumnoOf(user), estados: ['CONFIRMADA'] })).filter((item) => item.cursadaHabilitada);
    const upcoming: (Clase & { edicion: string; propuesta: string })[] = [];
    for (const inscripcion of activas) {
      const selected = inscripcion.modoInscripcion === 'FLEXIBLE' ? await this.inscripciones.listComponentes(inscripcion.id) : [];
      const ofertas = new Set(selected.filter((item) => ['CONFIRMADA', 'APROBADA'].includes(item.estado)).map((item) => item.ofertaId));
      for (const clase of await this.ediciones.listClases(inscripcion.edicionId)) {
        if (clase.fecha < today) continue;
        if (clase.ofertaId !== null && !ofertas.has(clase.ofertaId)) continue;
        upcoming.push({ ...clase, edicion: inscripcion.edicion, propuesta: inscripcion.propuesta });
      }
    }
    return upcoming.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.horaInicio.localeCompare(b.horaInicio)).slice(0, limit);
  }

  private async withDetail(inscripcion: Inscripcion): Promise<MiInscripcion> {
    return {
      ...inscripcion,
      cuotas: await this.inscripciones.cuotas(inscripcion.id),
      componentes: await this.inscripciones.listComponentes(inscripcion.id),
    };
  }

  private async own(user: CurrentUser, id: number): Promise<Inscripcion> {
    const inscripcion = await this.inscripciones.get(id);
    if (inscripcion.alumnoId !== this.alumnoOf(user)) throw new NotFoundException('Inscripción inexistente');
    return inscripcion;
  }

  private alumnoOf(user: CurrentUser): number {
    if (user.alumnoId === null) throw new ConflictException('El usuario no tiene legajo de alumno');
    return user.alumnoId;
  }
}

function toDisponible(edicion: Edicion, propuesta: Propuesta, arancel: ArancelRecord | null, mine: Inscripcion | null): PropuestaDisponible {
  const accion: AccionDisponible = mine
    ? 'YA_INSCRIPTO'
    : edicion.disponibles > 0 && edicion.enEspera === 0
      ? 'INSCRIBIRME'
      : edicion.listaEspera
        ? 'LISTA_ESPERA'
        : 'SIN_CUPO';
  return {
    edicionId: edicion.id,
    edicion: edicion.nombre,
    propuestaId: propuesta.id,
    codigo: propuesta.codigo,
    propuesta: propuesta.nombre,
    descripcion: propuesta.descripcion,
    tipo: propuesta.tipo,
    duracion: propuesta.duracion,
    modalidad: edicion.modalidad,
    modoInscripcion: edicion.modoInscripcion,
    inicio: edicion.inicio,
    fin: edicion.fin,
    inscripcionHasta: edicion.inscripcionHasta,
    cupoMaximo: edicion.cupoMaximo,
    disponibles: edicion.disponibles,
    enEspera: edicion.enEspera,
    listaEspera: edicion.listaEspera,
    requisitos: [propuesta.requisitos, edicion.requisitos].filter(Boolean).join('\n') || null,
    arancel: arancel
      ? {
          tipo: arancel.tipo,
          nombre: arancel.nombre,
          importeMatricula: arancel.importeMatricula,
          importeUnico: arancel.importeUnico,
          cantidadCuotas: arancel.cantidadCuotas,
          importeCuota: arancel.importeCuota,
        }
      : null,
    miInscripcion: mine ? { id: mine.id, estado: mine.estado } : null,
    accion,
  };
}

export type { CuotaView };
