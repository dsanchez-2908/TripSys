import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AlumnosRepository } from '../alumnos/alumnos.repository.js';
import { Clock } from '../common/clock.js';
import type { Env } from '../config/env.schema.js';
import { EdicionesService } from '../ediciones/ediciones.service.js';
import { EmailService } from '../notifications/email.js';
import { PropuestasService } from '../propuestas/propuestas.service.js';
import { SettingsService } from '../settings/settings.service.js';
import type { CurrentUser } from '../users/current-user.js';
import { UsersService } from '../users/users.service.js';
import { buildConsultaNuevaEmail, buildConsultaRespondidaEmail } from './consulta-emails.js';
import { type ConsultaModo, effectiveConsultaModo, isVisibleToStudent, publicAuthorName } from './consulta.domain.js';
import { type Consulta, type ConsultaFilter, ConsultasRepository } from './consultas.repository.js';

export type ConsultaAlumnoView = {
  id: number;
  pregunta: string;
  estado: Consulta['estado'];
  respuesta: string | null;
  esMia: boolean;
  /** Solo en las de otros alumnos: nombre e inicial del apellido. */
  autor: string | null;
  createdAt: string;
  respondidaAt: string | null;
};

export type ConsultasDeEdicion = { modo: ConsultaModo; consultas: ConsultaAlumnoView[] };

const DEFAULT_MAX_PENDING = 3;

@Injectable()
export class ConsultasService {
  constructor(
    private readonly repository: ConsultasRepository,
    private readonly ediciones: EdicionesService,
    private readonly propuestas: PropuestasService,
    private readonly alumnos: AlumnosRepository,
    private readonly users: UsersService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** Modo vigente para una edición: el de la edición y, si no define nada, el de su propuesta. */
  async modoOf(edicionId: number): Promise<ConsultaModo> {
    const edicion = await this.ediciones.get(edicionId);
    const propuesta = await this.propuestas.get(edicion.propuestaId);
    return effectiveConsultaModo(edicion.consultas, propuesta.consultas);
  }

  /** Lo que ve un alumno: sus consultas y, si son públicas, las respondidas de los demás. */
  async forStudent(user: CurrentUser, edicionId: number): Promise<ConsultasDeEdicion> {
    const alumnoId = this.alumnoOf(user);
    const modo = await this.modoOf(edicionId);
    const all = await this.repository.list({ edicionId });
    const consultas = all
      .filter((consulta) => isVisibleToStudent(consulta, alumnoId, modo))
      .map((consulta): ConsultaAlumnoView => {
        const esMia = consulta.alumnoId === alumnoId;
        return {
          id: consulta.id,
          pregunta: consulta.pregunta,
          estado: consulta.estado,
          respuesta: consulta.estado === 'RESPONDIDA' ? consulta.respuesta : null,
          esMia,
          autor: esMia ? null : publicAuthorName(consulta.alumnoNombre, consulta.alumnoApellido),
          createdAt: consulta.createdAt,
          respondidaAt: consulta.respondidaAt,
        };
      });
    return { modo, consultas };
  }

  async ask(user: CurrentUser, edicionId: number, pregunta: string): Promise<ConsultaAlumnoView> {
    const alumnoId = this.alumnoOf(user);
    const modo = await this.modoOf(edicionId);
    if (modo === 'DESHABILITADAS') throw new BadRequestException('Esta propuesta no recibe consultas');
    const max = await this.settings.number('consulta.maxPendientesPorAlumno', DEFAULT_MAX_PENDING);
    if (max > 0 && (await this.repository.countPendingOf(alumnoId, edicionId)) >= max) {
      throw new ConflictException('Ya tenés consultas sin responder sobre esta propuesta. Esperá la respuesta antes de enviar otra.');
    }
    const id = await this.repository.insert({ edicionId, alumnoId, pregunta });
    const consulta = (await this.repository.findById(id))!;
    const recipients = await this.responsibleEmails();
    await this.email.send(buildConsultaNuevaEmail(consulta, `${this.baseUrl()}/admin/consultas`, recipients));
    return {
      id: consulta.id,
      pregunta: consulta.pregunta,
      estado: consulta.estado,
      respuesta: null,
      esMia: true,
      autor: null,
      createdAt: consulta.createdAt,
      respondidaAt: null,
    };
  }

  list(filter: ConsultaFilter): Promise<Consulta[]> {
    return this.repository.list(filter);
  }

  countPending(): Promise<number> {
    return this.repository.countPending();
  }

  async get(id: number): Promise<Consulta> {
    const consulta = await this.repository.findById(id);
    if (!consulta) throw new NotFoundException('Consulta inexistente');
    return consulta;
  }

  /** Responde (o corrige la respuesta) y se lo avisa al alumno por mail. */
  async answer(actor: CurrentUser, id: number, respuesta: string): Promise<Consulta> {
    const consulta = await this.get(id);
    if (consulta.estado === 'DESCARTADA') throw new ConflictException('La consulta fue descartada');
    if (!(await this.repository.answer(id, respuesta, actor.id, this.clock.now()))) {
      throw new ConflictException('La consulta ya no admite respuesta');
    }
    const answered = await this.get(id);
    const alumno = await this.alumnos.findById(answered.alumnoId);
    if (alumno?.email) {
      const modo = await this.modoOf(answered.edicionId);
      await this.email.send(buildConsultaRespondidaEmail(answered, `${this.baseUrl()}/alumno/propuestas/${answered.edicionId}`, alumno.email, modo));
    }
    return answered;
  }

  /** Modera: una consulta inapropiada deja de verse para los demás alumnos. */
  async discard(actor: CurrentUser, id: number): Promise<Consulta> {
    const consulta = await this.get(id);
    if (consulta.estado === 'DESCARTADA') throw new ConflictException('La consulta ya fue descartada');
    await this.repository.discard(id, actor.id, this.clock.now());
    return this.get(id);
  }

  private alumnoOf(user: CurrentUser): number {
    if (user.alumnoId === null) throw new ConflictException('El usuario no tiene legajo de alumno');
    return user.alumnoId;
  }

  /** Emails configurados (`consulta.emailsResponsables`) o, si no hay, los usuarios activos Administrador y Supervisor. */
  private async responsibleEmails(): Promise<string[]> {
    const configured = (await this.settings.text('consulta.emailsResponsables', ''))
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
