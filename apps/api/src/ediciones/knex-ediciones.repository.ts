import { Injectable } from '@nestjs/common';
import { KnexConnection } from '../database/transactions.js';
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
import type { EdicionEstado } from './edicion.domain.js';

type Row = Record<string, unknown>;

@Injectable()
export class KnexEdicionesRepository extends EdicionesRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(filter: EdicionFilter): Promise<Edicion[]> {
    const query = this.edicionesQuery().orderBy('e.feInicio', 'desc').orderBy('e.cdEdicion', 'desc');
    if (filter.propuestaId) query.where('e.cdPropuesta', filter.propuestaId);
    if (filter.estado) query.where('e.dsEstado', filter.estado);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) => builder.where('e.dsEdicion', 'like', term).orWhere('p.dsPropuesta', 'like', term).orWhere('p.dsCodigo', 'like', term));
    }
    return (await query).map(toEdicion);
  }

  async findById(id: number): Promise<Edicion | null> {
    const row = await this.edicionesQuery().where('e.cdEdicion', id).first();
    return row ? toEdicion(row) : null;
  }

  async create(input: EdicionInput): Promise<number> {
    const [id] = await this.connection.current()('TD_EDICIONES').insert({ cdPropuesta: input.propuestaId, ...toEdicionColumns(input) });
    return id;
  }

  async update(id: number, input: Partial<Omit<EdicionInput, 'propuestaId'>>): Promise<void> {
    const columns = toEdicionColumns(input);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()('TD_EDICIONES').where({ cdEdicion: id }).update(columns);
  }

  async setEstado(id: number, estado: EdicionEstado): Promise<void> {
    await this.connection.current()('TD_EDICIONES').where({ cdEdicion: id }).update({ dsEstado: estado });
  }

  async listOfertas(edicionId: number): Promise<Oferta[]> {
    const rows = await this.ofertasQuery().where('ec.cdEdicion', edicionId).orderBy(['c.nuOrden', 'ec.cdEdicionComponente']);
    return rows.map(toOferta);
  }

  async findOferta(id: number): Promise<Oferta | null> {
    const row = await this.ofertasQuery().where('ec.cdEdicionComponente', id).first();
    return row ? toOferta(row) : null;
  }

  async createOferta(edicionId: number, input: OfertaInput): Promise<number> {
    const [id] = await this.connection.current()('TD_EDICIONES_COMPONENTES').insert({
      cdEdicion: edicionId,
      cdComponente: input.componenteId,
      ...toOfertaColumns(input),
    });
    return id;
  }

  async updateOferta(id: number, input: Partial<Omit<OfertaInput, 'componenteId'>>): Promise<void> {
    const columns = toOfertaColumns(input);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()('TD_EDICIONES_COMPONENTES').where({ cdEdicionComponente: id }).update(columns);
  }

  async listClases(edicionId: number): Promise<Clase[]> {
    const rows = await this.clasesQuery().where('cl.cdEdicion', edicionId).orderBy(['cl.feClase', 'cl.feHoraInicio', 'cl.cdClase']);
    return rows.map(toClase);
  }

  async findClase(id: number): Promise<Clase | null> {
    const row = await this.clasesQuery().where('cl.cdClase', id).first();
    return row ? toClase(row) : null;
  }

  async createClase(edicionId: number, input: ClaseInput): Promise<number> {
    const [id] = await this.connection.current()('TD_CLASES').insert({ cdEdicion: edicionId, ...toClaseColumns(input) });
    return id;
  }

  async updateClase(id: number, input: Partial<ClaseInput>): Promise<void> {
    const columns = toClaseColumns(input);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()('TD_CLASES').where({ cdClase: id }).update(columns);
  }

  async deleteClase(id: number): Promise<void> {
    await this.connection.current()('TD_CLASES').where({ cdClase: id }).delete();
  }

  async claseHasAsistencias(id: number): Promise<boolean> {
    return (await this.connection.current()('TD_ASISTENCIAS').where({ cdClase: id }).first('cdAsistencia')) !== undefined;
  }

  private edicionesQuery() {
    return this.connection
      .current()('TD_EDICIONES as e')
      .join('TD_PROPUESTAS as p', 'p.cdPropuesta', 'e.cdPropuesta')
      .join('TD_MODALIDADES as m', 'm.cdModalidad', 'e.cdModalidad')
      .join('VW_EDICIONES_CUPO as c', 'c.cdEdicion', 'e.cdEdicion')
      .select(
        'e.*',
        'p.dsPropuesta',
        'p.dsCodigo',
        'p.dsModoInscripcion',
        'p.snRequiereAsistencia',
        'm.dsModalidad',
        'c.nuOcupados',
        'c.nuDisponibles',
        'c.nuEnEspera',
      );
  }

  private ofertasQuery() {
    return this.connection
      .current()('TD_EDICIONES_COMPONENTES as ec')
      .join('TD_COMPONENTES as c', 'c.cdComponente', 'ec.cdComponente')
      .join('VW_EDICIONES_COMPONENTES_CUPO as v', 'v.cdEdicionComponente', 'ec.cdEdicionComponente')
      .select('ec.*', 'c.dsComponente', 'c.snObligatorio', 'v.nuOcupados', 'v.nuDisponibles', 'v.nuEnEspera');
  }

  private clasesQuery() {
    return this.connection
      .current()('TD_CLASES as cl')
      .join('TD_PROFESORES as p', 'p.cdProfesor', 'cl.cdProfesor')
      .leftJoin('TD_EDICIONES_COMPONENTES as ec', 'ec.cdEdicionComponente', 'cl.cdEdicionComponente')
      .leftJoin('TD_COMPONENTES as c', 'c.cdComponente', 'ec.cdComponente')
      .select('cl.*', 'p.dsNombre', 'p.dsApellido', 'c.dsComponente');
  }
}

function toEdicionColumns(input: Partial<EdicionInput>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (input.nombre !== undefined) columns.dsEdicion = input.nombre;
  if (input.inicio !== undefined) columns.feInicio = input.inicio;
  if (input.fin !== undefined) columns.feFin = input.fin;
  if (input.modalidadId !== undefined) columns.cdModalidad = input.modalidadId;
  if (input.cupoMaximo !== undefined) columns.nuCupoMaximo = input.cupoMaximo;
  if (input.listaEspera !== undefined) columns.snListaEspera = input.listaEspera ? 1 : 0;
  if (input.inscripcionDesde !== undefined) columns.feInscripcionDesde = input.inscripcionDesde;
  if (input.inscripcionHasta !== undefined) columns.feInscripcionHasta = input.inscripcionHasta;
  if (input.requisitos !== undefined) columns.dsRequisitos = input.requisitos;
  if (input.requisitosBeca !== undefined) columns.dsRequisitosBeca = input.requisitosBeca;
  if (input.consultas !== undefined) columns.dsConsultas = input.consultas;
  return columns;
}

function toOfertaColumns(input: Partial<OfertaInput>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (input.inicio !== undefined) columns.feInicio = input.inicio;
  if (input.fin !== undefined) columns.feFin = input.fin;
  if (input.cupoMaximo !== undefined) columns.nuCupoMaximo = input.cupoMaximo;
  if (input.listaEspera !== undefined) columns.snListaEspera = input.listaEspera ? 1 : 0;
  if (input.requisitos !== undefined) columns.dsRequisitos = input.requisitos;
  if (input.activo !== undefined) columns.snActivo = input.activo ? 1 : 0;
  return columns;
}

function toClaseColumns(input: Partial<ClaseInput>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (input.ofertaId !== undefined) columns.cdEdicionComponente = input.ofertaId;
  if (input.profesorId !== undefined) columns.cdProfesor = input.profesorId;
  if (input.numero !== undefined) columns.nuClase = input.numero;
  if (input.fecha !== undefined) columns.feClase = input.fecha;
  if (input.horaInicio !== undefined) columns.feHoraInicio = input.horaInicio;
  if (input.horaFin !== undefined) columns.feHoraFin = input.horaFin;
  if (input.tema !== undefined) columns.dsTema = input.tema;
  if (input.lugar !== undefined) columns.dsLugar = input.lugar;
  if (input.esVirtual !== undefined) columns.snVirtual = input.esVirtual ? 1 : 0;
  if (input.linkProfesor !== undefined) columns.dsLinkProfesor = input.linkProfesor;
  if (input.linkAlumnos !== undefined) columns.dsLinkAlumnos = input.linkAlumnos;
  return columns;
}

const hhmm = (value: unknown): string => String(value).slice(0, 5);

function toEdicion(row: Row): Edicion {
  return {
    id: row.cdEdicion as number,
    propuestaId: row.cdPropuesta as number,
    propuesta: row.dsPropuesta as string,
    propuestaCodigo: row.dsCodigo as string,
    modoInscripcion: row.dsModoInscripcion as Edicion['modoInscripcion'],
    requiereAsistencia: row.snRequiereAsistencia === 1,
    nombre: row.dsEdicion as string,
    inicio: row.feInicio as string,
    fin: row.feFin as string,
    modalidadId: row.cdModalidad as number,
    modalidad: row.dsModalidad as string,
    cupoMaximo: (row.nuCupoMaximo as number | null) ?? null,
    listaEspera: row.snListaEspera === 1,
    inscripcionDesde: row.feInscripcionDesde as string,
    inscripcionHasta: row.feInscripcionHasta as string,
    requisitos: row.dsRequisitos as string | null,
    requisitosBeca: (row.dsRequisitosBeca as string | null) ?? null,
    consultas: (row.dsConsultas as Edicion['consultas']) ?? null,
    estado: row.dsEstado as EdicionEstado,
    ocupados: Number(row.nuOcupados),
    disponibles: row.nuDisponibles === null || row.nuDisponibles === undefined ? null : Number(row.nuDisponibles),
    enEspera: Number(row.nuEnEspera),
  };
}

function toOferta(row: Row): Oferta {
  return {
    id: row.cdEdicionComponente as number,
    edicionId: row.cdEdicion as number,
    componenteId: row.cdComponente as number,
    componente: row.dsComponente as string,
    obligatorio: row.snObligatorio === 1,
    inicio: row.feInicio as string | null,
    fin: row.feFin as string | null,
    cupoMaximo: row.nuCupoMaximo as number,
    listaEspera: row.snListaEspera === 1,
    requisitos: row.dsRequisitos as string | null,
    activo: row.snActivo === 1,
    ocupados: Number(row.nuOcupados),
    disponibles: Number(row.nuDisponibles),
    enEspera: Number(row.nuEnEspera),
  };
}

function toClase(row: Row): Clase {
  return {
    id: row.cdClase as number,
    edicionId: row.cdEdicion as number,
    ofertaId: row.cdEdicionComponente as number | null,
    componente: row.dsComponente as string | null,
    profesorId: row.cdProfesor as number,
    profesor: `${row.dsNombre as string} ${row.dsApellido as string}`,
    numero: row.nuClase as number,
    fecha: row.feClase as string,
    horaInicio: hhmm(row.feHoraInicio),
    horaFin: hhmm(row.feHoraFin),
    tema: row.dsTema as string | null,
    lugar: row.dsLugar as string | null,
    esVirtual: row.snVirtual === 1,
    linkProfesor: (row.dsLinkProfesor as string | null) ?? null,
    linkAlumnos: (row.dsLinkAlumnos as string | null) ?? null,
  };
}
