import type { ConsultaModo } from '../consultas/consulta.domain.js';
import type { EdicionEstado } from './edicion.domain.js';
import type { ModoInscripcion } from '../propuestas/propuestas.repository.js';

export type Edicion = {
  id: number;
  propuestaId: number;
  propuesta: string;
  propuestaCodigo: string;
  modoInscripcion: ModoInscripcion;
  requiereAsistencia: boolean;
  nombre: string;
  inicio: string;
  fin: string;
  modalidadId: number;
  modalidad: string;
  /** `null` = sin límite de lugares. */
  cupoMaximo: number | null;
  listaEspera: boolean;
  inscripcionDesde: string;
  inscripcionHasta: string;
  requisitos: string | null;
  /** Condiciones para pedir una beca en esta edición (si está vacío rige el de la propuesta). */
  requisitosBeca: string | null;
  /** Consultas de los alumnos; `null` = rige la configuración de la propuesta. */
  consultas: ConsultaModo | null;
  estado: EdicionEstado;
  ocupados: number;
  /** `null` = sin límite. */
  disponibles: number | null;
  enEspera: number;
};

export type EdicionInput = {
  propuestaId: number;
  nombre: string;
  inicio: string;
  fin: string;
  modalidadId: number;
  cupoMaximo: number | null;
  listaEspera: boolean;
  inscripcionDesde: string;
  inscripcionHasta: string;
  requisitos: string | null;
  requisitosBeca: string | null;
  consultas: ConsultaModo | null;
};

export type EdicionFilter = { propuestaId?: number; estado?: EdicionEstado; search?: string };

export type Oferta = {
  id: number;
  edicionId: number;
  componenteId: number;
  componente: string;
  obligatorio: boolean;
  inicio: string | null;
  fin: string | null;
  cupoMaximo: number;
  listaEspera: boolean;
  requisitos: string | null;
  activo: boolean;
  ocupados: number;
  disponibles: number;
  enEspera: number;
};

export type OfertaInput = {
  componenteId: number;
  inicio: string | null;
  fin: string | null;
  cupoMaximo: number;
  listaEspera: boolean;
  requisitos: string | null;
  activo: boolean;
};

export type Clase = {
  id: number;
  edicionId: number;
  ofertaId: number | null;
  componente: string | null;
  profesorId: number;
  profesor: string;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  lugar: string | null;
  /** Clase virtual: cada rol tiene su propio link de videollamada. */
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
};

export type ClaseInput = {
  ofertaId: number | null;
  profesorId: number;
  numero: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  tema: string | null;
  lugar: string | null;
  esVirtual: boolean;
  linkProfesor: string | null;
  linkAlumnos: string | null;
};

/** Puerto de persistencia de ediciones, ofertas de componentes y cronograma de clases. */
export abstract class EdicionesRepository {
  abstract list(filter: EdicionFilter): Promise<Edicion[]>;
  abstract findById(id: number): Promise<Edicion | null>;
  abstract create(input: EdicionInput): Promise<number>;
  abstract update(id: number, input: Partial<Omit<EdicionInput, 'propuestaId'>>): Promise<void>;
  abstract setEstado(id: number, estado: EdicionEstado): Promise<void>;

  abstract listOfertas(edicionId: number): Promise<Oferta[]>;
  abstract findOferta(id: number): Promise<Oferta | null>;
  abstract createOferta(edicionId: number, input: OfertaInput): Promise<number>;
  abstract updateOferta(id: number, input: Partial<Omit<OfertaInput, 'componenteId'>>): Promise<void>;

  abstract listClases(edicionId: number): Promise<Clase[]>;
  abstract findClase(id: number): Promise<Clase | null>;
  abstract createClase(edicionId: number, input: ClaseInput): Promise<number>;
  abstract updateClase(id: number, input: Partial<ClaseInput>): Promise<void>;
  abstract deleteClase(id: number): Promise<void>;
  abstract claseHasAsistencias(id: number): Promise<boolean>;
}
