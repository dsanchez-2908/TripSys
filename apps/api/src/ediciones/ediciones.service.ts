import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ProfesoresRepository } from '../profesores/profesores.repository.js';
import type { Arancel } from '../propuestas/arancel.domain.js';
import type { ArancelRecord } from '../propuestas/propuestas.repository.js';
import { PropuestasService } from '../propuestas/propuestas.service.js';
import { type EdicionEstado, assertEdicionDates, assertTransition } from './edicion.domain.js';
import { EdicionHooks } from './edicion-hooks.js';
import {
  type Clase,
  type ClaseInput,
  type Edicion,
  type EdicionFilter,
  type EdicionInput,
  EdicionesRepository,
  type Oferta,
  type OfertaInput,
} from './ediciones.repository.js';

export type ClaseCreateInput = Omit<ClaseInput, 'numero'> & { numero?: number };

type VirtualData = Pick<ClaseInput, 'esVirtual' | 'linkProfesor' | 'linkAlumnos'>;

const TERMINAL: readonly EdicionEstado[] = ['FINALIZADA', 'CANCELADA'];

@Injectable()
export class EdicionesService {
  constructor(
    private readonly repository: EdicionesRepository,
    private readonly propuestas: PropuestasService,
    private readonly profesores: ProfesoresRepository,
    private readonly hooks: EdicionHooks,
  ) {}

  list(filter: EdicionFilter): Promise<Edicion[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Edicion> {
    const edicion = await this.repository.findById(id);
    if (!edicion) throw new NotFoundException('Edición inexistente');
    return edicion;
  }

  async create(input: EdicionInput): Promise<Edicion> {
    const propuesta = await this.propuestas.get(input.propuestaId);
    if (!propuesta.activa) throw new BadRequestException('La propuesta está inactiva');
    assertEdicionDates(input);
    return this.get(await this.repository.create(input));
  }

  async update(id: number, input: Partial<Omit<EdicionInput, 'propuestaId'>>): Promise<Edicion> {
    const current = await this.get(id);
    this.assertEditable(current);
    assertEdicionDates({
      inicio: input.inicio ?? current.inicio,
      fin: input.fin ?? current.fin,
      inscripcionDesde: input.inscripcionDesde ?? current.inscripcionDesde,
      inscripcionHasta: input.inscripcionHasta ?? current.inscripcionHasta,
      cupoMaximo: input.cupoMaximo === undefined ? current.cupoMaximo : input.cupoMaximo,
    });
    if (input.cupoMaximo !== undefined && input.cupoMaximo !== null && input.cupoMaximo < current.ocupados) {
      throw new BadRequestException(`El cupo no puede ser menor a los lugares ya ocupados (${current.ocupados})`);
    }
    await this.repository.update(id, input);
    // Más lugares (o quitar el límite) libera a quienes esperan.
    const grew = input.cupoMaximo === null ? current.cupoMaximo !== null : input.cupoMaximo !== undefined && current.cupoMaximo !== null && input.cupoMaximo > current.cupoMaximo;
    if (grew) await this.hooks.cupoChanged(id);
    return this.get(id);
  }

  /** Para abrir la inscripción la edición necesita un arancel definido (puede ser "gratuita"). */
  async changeState(id: number, estado: EdicionEstado): Promise<Edicion> {
    const current = await this.get(id);
    assertTransition(current.estado, estado);
    if (estado === 'ABIERTA' && !(await this.propuestas.effectiveArancel(current.propuestaId, id))) {
      throw new BadRequestException('Configurá el arancel (o marcala como gratuita) antes de abrir la inscripción');
    }
    await this.repository.setEstado(id, estado);
    if (estado === 'CANCELADA') await this.hooks.cancelada(id);
    return this.get(id);
  }

  async getArancel(id: number): Promise<{ propio: ArancelRecord | null; vigente: ArancelRecord | null }> {
    const edicion = await this.get(id);
    return {
      propio: await this.propuestas.getArancel({ edicionId: id }),
      vigente: await this.propuestas.effectiveArancel(edicion.propuestaId, id),
    };
  }

  async saveArancel(id: number, arancel: Arancel): Promise<ArancelRecord> {
    this.assertEditable(await this.get(id));
    return this.propuestas.saveArancel({ edicionId: id }, arancel);
  }

  async listOfertas(edicionId: number): Promise<Oferta[]> {
    await this.get(edicionId);
    return this.repository.listOfertas(edicionId);
  }

  async createOferta(edicionId: number, input: OfertaInput): Promise<Oferta> {
    const edicion = await this.get(edicionId);
    this.assertEditable(edicion);
    if (edicion.modoInscripcion !== 'FLEXIBLE') {
      throw new BadRequestException('Solo las propuestas de inscripción flexible ofrecen componentes por edición');
    }
    const componente = await this.propuestas.getComponente(input.componenteId);
    if (componente.propuestaId !== edicion.propuestaId || !componente.activo) {
      throw new BadRequestException('El componente no pertenece a la propuesta o está inactivo');
    }
    if ((await this.repository.listOfertas(edicionId)).some((oferta) => oferta.componenteId === input.componenteId)) {
      throw new BadRequestException('El componente ya está ofrecido en esta edición');
    }
    return this.getOferta(await this.repository.createOferta(edicionId, input));
  }

  async updateOferta(edicionId: number, ofertaId: number, input: Partial<Omit<OfertaInput, 'componenteId'>>): Promise<Oferta> {
    this.assertEditable(await this.get(edicionId));
    const oferta = await this.getOferta(ofertaId);
    if (oferta.edicionId !== edicionId) throw new NotFoundException('Oferta inexistente');
    if (input.cupoMaximo !== undefined && input.cupoMaximo < oferta.ocupados) {
      throw new BadRequestException(`El cupo no puede ser menor a los lugares ya ocupados (${oferta.ocupados})`);
    }
    await this.repository.updateOferta(ofertaId, input);
    if (input.cupoMaximo !== undefined && input.cupoMaximo > oferta.cupoMaximo) await this.hooks.ofertaCupoChanged(ofertaId);
    return this.getOferta(ofertaId);
  }

  async getOferta(id: number): Promise<Oferta> {
    const oferta = await this.repository.findOferta(id);
    if (!oferta) throw new NotFoundException('Oferta inexistente');
    return oferta;
  }

  async listClases(edicionId: number): Promise<Clase[]> {
    await this.get(edicionId);
    return this.repository.listClases(edicionId);
  }

  /** El docente se asigna clase por clase: una edición puede tener varios docentes. */
  async createClase(edicionId: number, input: ClaseCreateInput): Promise<Clase> {
    const edicion = await this.get(edicionId);
    this.assertEditable(edicion);
    await this.assertClaseValida(edicion, input);
    const numero = input.numero ?? (await this.nextClaseNumber(edicionId));
    return this.getClase(await this.repository.createClase(edicionId, { ...input, ...normalizeVirtual(input), numero }));
  }

  async updateClase(id: number, input: Partial<ClaseInput>): Promise<Clase> {
    const clase = await this.getClase(id);
    const edicion = await this.get(clase.edicionId);
    this.assertEditable(edicion);
    const virtual: VirtualData = {
      esVirtual: input.esVirtual ?? clase.esVirtual,
      linkProfesor: input.linkProfesor === undefined ? clase.linkProfesor : input.linkProfesor,
      linkAlumnos: input.linkAlumnos === undefined ? clase.linkAlumnos : input.linkAlumnos,
    };
    await this.assertClaseValida(edicion, {
      ofertaId: input.ofertaId === undefined ? clase.ofertaId : input.ofertaId,
      profesorId: input.profesorId ?? clase.profesorId,
      fecha: input.fecha ?? clase.fecha,
      horaInicio: input.horaInicio ?? clase.horaInicio,
      horaFin: input.horaFin ?? clase.horaFin,
      ...virtual,
    });
    await this.repository.updateClase(id, { ...input, ...normalizeVirtual(virtual) });
    return this.getClase(id);
  }

  async deleteClase(id: number): Promise<void> {
    await this.getClase(id);
    if (await this.repository.claseHasAsistencias(id)) {
      throw new BadRequestException('La clase ya tiene asistencia registrada y no se puede eliminar');
    }
    await this.repository.deleteClase(id);
  }

  async getClase(id: number): Promise<Clase> {
    const clase = await this.repository.findClase(id);
    if (!clase) throw new NotFoundException('Clase inexistente');
    return clase;
  }

  private async assertClaseValida(
    edicion: Edicion,
    clase: Pick<ClaseInput, 'ofertaId' | 'profesorId' | 'fecha' | 'horaInicio' | 'horaFin'> & VirtualData,
  ): Promise<void> {
    const problems: string[] = [];
    if (clase.horaFin <= clase.horaInicio) problems.push('La hora de fin debe ser posterior a la de inicio');
    if (clase.esVirtual) {
      if (!clase.linkProfesor) problems.push('Una clase virtual necesita el link de la videollamada para el profesor');
      if (!clase.linkAlumnos) problems.push('Una clase virtual necesita el link de la videollamada para los alumnos');
    }
    if (clase.fecha < edicion.inicio || clase.fecha > edicion.fin) {
      problems.push('La fecha de la clase debe estar dentro de las fechas de la edición');
    }
    const profesor = await this.profesores.findById(clase.profesorId);
    if (!profesor || !profesor.activo) problems.push('El docente no existe o está inactivo');
    if (clase.ofertaId !== null) {
      const oferta = await this.repository.findOferta(clase.ofertaId);
      if (!oferta || oferta.edicionId !== edicion.id) problems.push('El componente no está ofrecido en esta edición');
    }
    if (problems.length > 0) throw new BadRequestException(problems);
  }

  private async nextClaseNumber(edicionId: number): Promise<number> {
    const clases = await this.repository.listClases(edicionId);
    return clases.reduce((max, clase) => Math.max(max, clase.numero), 0) + 1;
  }

  private assertEditable(edicion: Edicion): void {
    if (TERMINAL.includes(edicion.estado)) throw new BadRequestException(`La edición está ${edicion.estado} y no admite cambios`);
  }
}

/** Una clase presencial no guarda links: al pasar de virtual a presencial se borran. */
function normalizeVirtual(data: VirtualData): VirtualData {
  return data.esVirtual ? data : { esVirtual: false, linkProfesor: null, linkAlumnos: null };
}
