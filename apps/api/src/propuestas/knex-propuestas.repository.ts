import { Injectable } from '@nestjs/common';
import { toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import type { Arancel } from './arancel.domain.js';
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

type PropuestaRow = {
  cdPropuesta: number;
  dsCodigo: string;
  dsPropuesta: string;
  dsDescripcion: string | null;
  cdTipoPropuesta: number;
  dsTipoPropuesta: string;
  cdModalidad: number;
  dsModalidad: string;
  cdDuracion: number;
  dsDuracion: string;
  dsModoInscripcion: Propuesta['modoInscripcion'];
  snRequiereAsistencia: number;
  dsRequisitos: string | null;
  dsRequisitosBeca: string | null;
  dsConsultas: Propuesta['consultas'];
  snActivo: number;
  feAlta: string;
  nuComponentes: number;
};

@Injectable()
export class KnexPropuestasRepository extends PropuestasRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(filter: PropuestaFilter): Promise<Propuesta[]> {
    const query = this.baseQuery().orderBy('p.dsPropuesta');
    if (filter.tipoId) query.where('p.cdTipoPropuesta', filter.tipoId);
    if (filter.activa !== undefined) query.where('p.snActivo', filter.activa ? 1 : 0);
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) => builder.where('p.dsPropuesta', 'like', term).orWhere('p.dsCodigo', 'like', term));
    }
    return (await query).map(toPropuesta);
  }

  async findById(id: number): Promise<Propuesta | null> {
    const row = await this.baseQuery().where('p.cdPropuesta', id).first();
    return row ? toPropuesta(row) : null;
  }

  async create(input: PropuestaInput): Promise<number> {
    const [id] = await this.connection.current()('TD_PROPUESTAS').insert(toColumns(input));
    return id;
  }

  async update(id: number, input: Partial<PropuestaInput>): Promise<void> {
    const columns = toColumns(input);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()('TD_PROPUESTAS').where({ cdPropuesta: id }).update(columns);
  }

  async codeExists(codigo: string, exceptId?: number): Promise<boolean> {
    const query = this.connection.current()('TD_PROPUESTAS').where({ dsCodigo: codigo });
    if (exceptId !== undefined) query.whereNot({ cdPropuesta: exceptId });
    return (await query.first('cdPropuesta')) !== undefined;
  }

  async hasInscripciones(id: number): Promise<boolean> {
    const row = await this.connection
      .current()('TD_INSCRIPCIONES as i')
      .join('TD_EDICIONES as e', 'e.cdEdicion', 'i.cdEdicion')
      .where('e.cdPropuesta', id)
      .first('i.cdInscripcion');
    return row !== undefined;
  }

  async listComponentes(propuestaId: number): Promise<Componente[]> {
    const rows = await this.connection.current()('TD_COMPONENTES').where({ cdPropuesta: propuestaId }).orderBy(['nuOrden', 'cdComponente']);
    return rows.map(toComponente);
  }

  async findComponente(id: number): Promise<Componente | null> {
    const row = await this.connection.current()('TD_COMPONENTES').where({ cdComponente: id }).first();
    return row ? toComponente(row) : null;
  }

  async createComponente(propuestaId: number, input: ComponenteInput): Promise<number> {
    const [id] = await this.connection.current()('TD_COMPONENTES').insert({ cdPropuesta: propuestaId, ...toComponenteColumns(input) });
    return id;
  }

  async updateComponente(id: number, input: Partial<ComponenteInput>): Promise<void> {
    const columns = toComponenteColumns(input);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()('TD_COMPONENTES').where({ cdComponente: id }).update(columns);
  }

  async findArancel(owner: ArancelOwner): Promise<ArancelRecord | null> {
    const row = await this.connection.current()('TD_ARANCELES').where(ownerColumns(owner)).where({ snActivo: 1 }).first();
    return row ? toArancel(row) : null;
  }

  async saveArancel(owner: ArancelOwner, arancel: Arancel): Promise<void> {
    const columns = {
      dsTipoArancel: arancel.tipo,
      dsArancel: arancel.nombre,
      nuImporteMatricula: arancel.importeMatricula,
      nuImporteUnico: arancel.importeUnico,
      nuCantidadCuotas: arancel.cantidadCuotas,
      nuImporteCuota: arancel.importeCuota,
      nuDiaVencimientoCuota: arancel.diaVencimientoCuota,
      snActivo: 1,
    };
    const existing = await this.connection.current()('TD_ARANCELES').where(ownerColumns(owner)).first('cdArancel');
    if (existing) {
      await this.connection.current()('TD_ARANCELES').where({ cdArancel: existing.cdArancel }).update(columns);
      return;
    }
    await this.connection.current()('TD_ARANCELES').insert({ ...ownerColumns(owner, true), ...columns });
  }

  private baseQuery() {
    return this.connection
      .current()('TD_PROPUESTAS as p')
      .join('TD_TIPOS_PROPUESTA as t', 't.cdTipoPropuesta', 'p.cdTipoPropuesta')
      .join('TD_MODALIDADES as m', 'm.cdModalidad', 'p.cdModalidad')
      .join('TD_DURACIONES as d', 'd.cdDuracion', 'p.cdDuracion')
      .select<PropuestaRow[]>(
        'p.*',
        't.dsTipoPropuesta',
        'm.dsModalidad',
        'd.dsDuracion',
        this.connection
          .current()
          .raw('(SELECT COUNT(*) FROM TD_COMPONENTES c WHERE c.cdPropuesta = p.cdPropuesta AND c.snActivo = 1) AS nuComponentes'),
      );
  }
}

function ownerColumns(owner: ArancelOwner, forInsert = false): Record<string, number | null> {
  if ('propuestaId' in owner) return forInsert ? { cdPropuesta: owner.propuestaId, cdEdicion: null } : { cdPropuesta: owner.propuestaId };
  return forInsert ? { cdPropuesta: null, cdEdicion: owner.edicionId } : { cdEdicion: owner.edicionId };
}

function toColumns(input: Partial<PropuestaInput>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (input.codigo !== undefined) columns.dsCodigo = input.codigo;
  if (input.nombre !== undefined) columns.dsPropuesta = input.nombre;
  if (input.descripcion !== undefined) columns.dsDescripcion = input.descripcion;
  if (input.tipoId !== undefined) columns.cdTipoPropuesta = input.tipoId;
  if (input.modalidadId !== undefined) columns.cdModalidad = input.modalidadId;
  if (input.duracionId !== undefined) columns.cdDuracion = input.duracionId;
  if (input.modoInscripcion !== undefined) columns.dsModoInscripcion = input.modoInscripcion;
  if (input.requiereAsistencia !== undefined) columns.snRequiereAsistencia = input.requiereAsistencia ? 1 : 0;
  if (input.requisitos !== undefined) columns.dsRequisitos = input.requisitos;
  if (input.requisitosBeca !== undefined) columns.dsRequisitosBeca = input.requisitosBeca;
  if (input.consultas !== undefined) columns.dsConsultas = input.consultas;
  if (input.activa !== undefined) columns.snActivo = input.activa ? 1 : 0;
  return columns;
}

function toComponenteColumns(input: Partial<ComponenteInput>): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (input.nombre !== undefined) columns.dsComponente = input.nombre;
  if (input.descripcion !== undefined) columns.dsDescripcion = input.descripcion;
  if (input.obligatorio !== undefined) columns.snObligatorio = input.obligatorio ? 1 : 0;
  if (input.orden !== undefined) columns.nuOrden = input.orden;
  if (input.activo !== undefined) columns.snActivo = input.activo ? 1 : 0;
  return columns;
}

function toPropuesta(row: PropuestaRow): Propuesta {
  return {
    id: row.cdPropuesta,
    codigo: row.dsCodigo,
    nombre: row.dsPropuesta,
    descripcion: row.dsDescripcion,
    tipoId: row.cdTipoPropuesta,
    tipo: row.dsTipoPropuesta,
    modalidadId: row.cdModalidad,
    modalidad: row.dsModalidad,
    duracionId: row.cdDuracion,
    duracion: row.dsDuracion,
    modoInscripcion: row.dsModoInscripcion,
    requiereAsistencia: row.snRequiereAsistencia === 1,
    requisitos: row.dsRequisitos,
    requisitosBeca: row.dsRequisitosBeca ?? null,
    consultas: row.dsConsultas ?? 'DESHABILITADAS',
    activa: row.snActivo === 1,
    cantidadComponentes: Number(row.nuComponentes),
    createdAt: toIso(row.feAlta)!,
  };
}

function toComponente(row: Record<string, unknown>): Componente {
  return {
    id: row.cdComponente as number,
    propuestaId: row.cdPropuesta as number,
    nombre: row.dsComponente as string,
    descripcion: row.dsDescripcion as string | null,
    obligatorio: row.snObligatorio === 1,
    orden: row.nuOrden as number,
    activo: row.snActivo === 1,
  };
}

function toArancel(row: Record<string, unknown>): ArancelRecord {
  return {
    id: row.cdArancel as number,
    tipo: row.dsTipoArancel as ArancelRecord['tipo'],
    nombre: row.dsArancel as string,
    importeMatricula: row.nuImporteMatricula as number,
    importeUnico: row.nuImporteUnico as number,
    cantidadCuotas: row.nuCantidadCuotas as number,
    importeCuota: row.nuImporteCuota as number,
    diaVencimientoCuota: row.nuDiaVencimientoCuota as number | null,
  };
}
