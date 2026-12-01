import type { ConsultaEstado } from './consulta.domain.js';

export type Consulta = {
  id: number;
  edicionId: number;
  edicion: string;
  propuestaId: number;
  propuesta: string;
  alumnoId: number;
  alumnoNombre: string;
  alumnoApellido: string;
  alumno: string;
  alumnoDni: string;
  pregunta: string;
  estado: ConsultaEstado;
  respuesta: string | null;
  respondidaPor: string | null;
  respondidaAt: string | null;
  createdAt: string;
};

export type ConsultaFilter = {
  estado?: ConsultaEstado;
  alumnoId?: number;
  edicionId?: number;
  propuestaId?: number;
  search?: string;
};

/** Puerto de persistencia de las consultas de los alumnos; el adaptador Knex está en `knex-consultas.repository.ts`. */
export abstract class ConsultasRepository {
  abstract insert(consulta: { edicionId: number; alumnoId: number; pregunta: string }): Promise<number>;
  abstract findById(id: number): Promise<Consulta | null>;
  abstract list(filter: ConsultaFilter): Promise<Consulta[]>;
  abstract countPendingOf(alumnoId: number, edicionId: number): Promise<number>;
  abstract countPending(): Promise<number>;
  /** Responde (o corrige la respuesta de) una consulta que no fue descartada. */
  abstract answer(id: number, respuesta: string, userId: number, at: Date): Promise<boolean>;
  abstract discard(id: number, userId: number, at: Date): Promise<boolean>;
}
