import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { type Arancel, assertValidArancel } from './arancel.domain.js';
import {
  type ArancelOwner,
  type ArancelRecord,
  type Componente,
  type ComponenteInput,
  type Propuesta,
  type PropuestaFilter,
  type PropuestaInput,
  PropuestasRepository,
} from './propuestas.repository.js';

@Injectable()
export class PropuestasService {
  constructor(private readonly repository: PropuestasRepository) {}

  list(filter: PropuestaFilter): Promise<Propuesta[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Propuesta> {
    const propuesta = await this.repository.findById(id);
    if (!propuesta) throw new NotFoundException('Propuesta inexistente');
    return propuesta;
  }

  async create(input: PropuestaInput): Promise<Propuesta> {
    if (await this.repository.codeExists(input.codigo)) throw new ConflictException(`Ya existe una propuesta con código ${input.codigo}`);
    return this.get(await this.repository.create(input));
  }

  async update(id: number, input: Partial<PropuestaInput>): Promise<Propuesta> {
    const current = await this.get(id);
    if (input.codigo && input.codigo !== current.codigo && (await this.repository.codeExists(input.codigo, id))) {
      throw new ConflictException(`Ya existe una propuesta con código ${input.codigo}`);
    }
    if (input.modoInscripcion && input.modoInscripcion !== current.modoInscripcion && (await this.repository.hasInscripciones(id))) {
      throw new BadRequestException('No se puede cambiar la modalidad de inscripción de una propuesta que ya tiene inscripciones');
    }
    await this.repository.update(id, input);
    return this.get(id);
  }

  async listComponentes(propuestaId: number): Promise<Componente[]> {
    await this.get(propuestaId);
    return this.repository.listComponentes(propuestaId);
  }

  async createComponente(propuestaId: number, input: ComponenteInput): Promise<Componente> {
    await this.get(propuestaId);
    const id = await this.repository.createComponente(propuestaId, input);
    return this.getComponente(id);
  }

  async updateComponente(id: number, input: Partial<ComponenteInput>): Promise<Componente> {
    await this.getComponente(id);
    await this.repository.updateComponente(id, input);
    return this.getComponente(id);
  }

  async getComponente(id: number): Promise<Componente> {
    const componente = await this.repository.findComponente(id);
    if (!componente) throw new NotFoundException('Componente inexistente');
    return componente;
  }

  async getArancel(owner: ArancelOwner): Promise<ArancelRecord | null> {
    return this.repository.findArancel(owner);
  }

  async saveArancel(owner: ArancelOwner, arancel: Arancel): Promise<ArancelRecord> {
    assertValidArancel(arancel);
    await this.repository.saveArancel(owner, arancel);
    return (await this.repository.findArancel(owner))!;
  }

  /** El arancel de la edición prevalece; si no tiene, rige el de la propuesta. */
  async effectiveArancel(propuestaId: number, edicionId: number): Promise<ArancelRecord | null> {
    return (await this.repository.findArancel({ edicionId })) ?? (await this.repository.findArancel({ propuestaId }));
  }
}
