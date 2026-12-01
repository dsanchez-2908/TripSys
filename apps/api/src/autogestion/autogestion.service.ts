import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AlumnosService } from '../alumnos/alumnos.service.js';
import { BecasService } from '../becas/becas.service.js';
import { type ConsultaModo, effectiveConsultaModo } from '../consultas/consulta.domain.js';
import { type ConsultaAlumnoView, type ConsultasDeEdicion, ConsultasService } from '../consultas/consultas.service.js';
import type { SolicitudBeca } from '../becas/becas.repository.js';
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
  /** El alumno solo ve si hay lugar: nunca la cantidad de cupos ni de inscriptos. */
  cupo: 'DISPONIBLE' | 'SIN_CUPO';
  listaEspera: boolean;
  requisitos: string | null;
  /** Condiciones para pedir una beca; `null` si la edición no ofrece becas. */
  requisitosBeca: string | null;
  /** Si la edición recibe consultas y de qué tipo (públicas: se ven las respondidas de otros alumnos). */
  consultas: ConsultaModo;
  arancel: Pick<ArancelRecord, 'tipo' | 'nombre' | 'importeMatricula' | 'importeUnico' | 'cantidadCuotas' | 'importeCuota'> | null;
  miInscripcion: { id: number; estado: Inscripcion['estado'] } | null;
  accion: AccionDisponible;
};

export type OfertaPublica = Omit<Oferta, 'cupoMaximo' | 'ocupados' | 'disponibles' | 'enEspera'> & { cupo: 'DISPONIBLE' | 'SIN_CUPO' };

export type ClasePublica = Omit<Clase, 'linkProfesor' | 'linkAlumnos'>;
/** Clase de una cursada del alumno: ve el link de alumnos (nunca el del profesor). */
export type ClaseAlumno = ClasePublica & { linkAlumnos: string | null; edicion: string; propuesta: string };

export type DetalleDisponible = PropuestaDisponible & { componentes: OfertaPublica[]; clases: ClasePublica[] };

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
    private readonly becas: BecasService,
    private readonly consultas: ConsultasService,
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
    return { ...base, componentes: componentes.filter((oferta) => oferta.activo).map(toOfertaPublica), clases: clases.map(toClasePublica) };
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

  /** Inscribe al alumno (o reutiliza su inscripción vigente) y le registra el pedido de beca; la vacante queda reservada mientras se evalúa. */
  async solicitarBeca(user: CurrentUser, edicionId: number, descripcion: string): Promise<SolicitudBeca> {
    const alumno = await this.alumnos.ownLegajo(user);
    await this.becas.assertOffered(edicionId);
    const existing = (await this.inscripciones.list({ alumnoId: alumno.id, edicionId, estados: LIVE_STATES }))[0];
    const inscripcion = existing ?? (await this.inscribirme(user, edicionId));
    return this.becas.request(user, inscripcion.id, descripcion);
  }

  async solicitarBecaDeInscripcion(user: CurrentUser, inscripcionId: number, descripcion: string): Promise<SolicitudBeca> {
    await this.own(user, inscripcionId);
    return this.becas.request(user, inscripcionId, descripcion);
  }

  /** Preguntas y respuestas de la propuesta: solo para ediciones que el alumno puede ver en su portal. */
  async consultasDe(user: CurrentUser, edicionId: number): Promise<ConsultasDeEdicion> {
    await this.assertVisible(user, edicionId);
    return this.consultas.forStudent(user, edicionId);
  }

  async consultar(user: CurrentUser, edicionId: number, pregunta: string): Promise<ConsultaAlumnoView> {
    await this.assertVisible(user, edicionId);
    return this.consultas.ask(user, edicionId, pregunta);
  }

  private async assertVisible(user: CurrentUser, edicionId: number): Promise<void> {
    if (!(await this.disponibles(user)).some((item) => item.edicionId === edicionId)) {
      throw new NotFoundException('La edición no está disponible para inscripción');
    }
  }

  misBecas(user: CurrentUser): Promise<SolicitudBeca[]> {
    return this.becas.list({ alumnoId: this.alumnoOf(user) });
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

  /** Próximas clases de las cursadas confirmadas y habilitadas del alumno, con el link de la videollamada si son virtuales. */
  async proximasClases(user: CurrentUser, limit: number): Promise<ClaseAlumno[]> {
    const today = todayInArgentina(this.clock);
    const activas = (await this.inscripciones.list({ alumnoId: this.alumnoOf(user), estados: ['CONFIRMADA'] })).filter((item) => item.cursadaHabilitada);
    const upcoming: ClaseAlumno[] = [];
    for (const inscripcion of activas) {
      const selected = inscripcion.modoInscripcion === 'FLEXIBLE' ? await this.inscripciones.listComponentes(inscripcion.id) : [];
      const ofertas = new Set(selected.filter((item) => ['CONFIRMADA', 'APROBADA'].includes(item.estado)).map((item) => item.ofertaId));
      for (const clase of await this.ediciones.listClases(inscripcion.edicionId)) {
        if (clase.fecha < today) continue;
        if (clase.ofertaId !== null && !ofertas.has(clase.ofertaId)) continue;
        const { linkProfesor: _hidden, ...visible } = clase;
        upcoming.push({ ...visible, edicion: inscripcion.edicion, propuesta: inscripcion.propuesta });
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

function toClasePublica(clase: Clase): ClasePublica {
  const { linkProfesor: _profesor, linkAlumnos: _alumnos, ...visible } = clase;
  return visible;
}

function toOfertaPublica(oferta: Oferta): OfertaPublica {
  const { cupoMaximo: _cupo, ocupados: _ocupados, disponibles, enEspera, ...rest } = oferta;
  return { ...rest, cupo: hasSeat({ disponibles, enEspera }) ? 'DISPONIBLE' : 'SIN_CUPO' };
}

function hasSeat(edicion: Pick<Edicion, 'disponibles' | 'enEspera'>): boolean {
  return (edicion.disponibles === null || edicion.disponibles > 0) && edicion.enEspera === 0;
}

function toDisponible(edicion: Edicion, propuesta: Propuesta, arancel: ArancelRecord | null, mine: Inscripcion | null): PropuestaDisponible {
  const accion: AccionDisponible = mine
    ? 'YA_INSCRIPTO'
    : hasSeat(edicion)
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
    cupo: hasSeat(edicion) ? 'DISPONIBLE' : 'SIN_CUPO',
    listaEspera: edicion.listaEspera,
    requisitos: [propuesta.requisitos, edicion.requisitos].filter(Boolean).join('\n') || null,
    requisitosBeca: arancel && arancel.tipo !== 'GRATUITA' ? edicion.requisitosBeca?.trim() || propuesta.requisitosBeca?.trim() || null : null,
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
    consultas: effectiveConsultaModo(edicion.consultas, propuesta.consultas),
    miInscripcion: mine ? { id: mine.id, estado: mine.estado } : null,
    accion,
  };
}

export type { CuotaView };
