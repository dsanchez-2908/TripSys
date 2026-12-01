import type { ConsultaModo } from '../consultas/consulta.domain.js';
import type { Arancel } from './arancel.domain.js';

export type ModoInscripcion = 'CERRADA' | 'FLEXIBLE';

export type Propuesta = {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  tipoId: number;
  tipo: string;
  modalidadId: number;
  modalidad: string;
  duracionId: number;
  duracion: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  requisitos: string | null;
  /** Condiciones para pedir una beca; vacío = la propuesta no ofrece becas. */
  requisitosBeca: string | null;
  /** Si los alumnos pueden consultar y quién ve las preguntas y respuestas. */
  consultas: ConsultaModo;
  activa: boolean;
  cantidadComponentes: number;
  createdAt: string;
};

export type PropuestaInput = {
  codigo: string;
  nombre: string;
  descripcion: string | null;
  tipoId: number;
  modalidadId: number;
  duracionId: number;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  requisitos: string | null;
  requisitosBeca: string | null;
  consultas: ConsultaModo;
  activa: boolean;
};

export type Componente = {
  id: number;
  propuestaId: number;
  nombre: string;
  descripcion: string | null;
  obligatorio: boolean;
  orden: number;
  activo: boolean;
};

export type ComponenteInput = Omit<Componente, 'id' | 'propuestaId'>;

export type PropuestaFilter = { search?: string; tipoId?: number; activa?: boolean };

export type ArancelOwner = { propuestaId: number } | { edicionId: number };

export type ArancelRecord = Arancel & { id: number };

/** Puerto de persistencia de propuestas, componentes y aranceles. */
export abstract class PropuestasRepository {
  abstract list(filter: PropuestaFilter): Promise<Propuesta[]>;
  abstract findById(id: number): Promise<Propuesta | null>;
  abstract create(input: PropuestaInput): Promise<number>;
  abstract update(id: number, input: Partial<PropuestaInput>): Promise<void>;
  abstract codeExists(codigo: string, exceptId?: number): Promise<boolean>;
  abstract hasInscripciones(id: number): Promise<boolean>;

  abstract listComponentes(propuestaId: number): Promise<Componente[]>;
  abstract findComponente(id: number): Promise<Componente | null>;
  abstract createComponente(propuestaId: number, input: ComponenteInput): Promise<number>;
  abstract updateComponente(id: number, input: Partial<ComponenteInput>): Promise<void>;

  abstract findArancel(owner: ArancelOwner): Promise<ArancelRecord | null>;
  abstract saveArancel(owner: ArancelOwner, arancel: Arancel): Promise<void>;
}
