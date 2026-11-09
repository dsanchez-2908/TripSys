import { Injectable } from '@nestjs/common';
import { KnexConnection } from '../database/transactions.js';
import { CATALOGS, type CatalogDefinition, type CatalogItem, type CatalogName } from './catalog-definitions.js';

export type CatalogValues = { nombre?: string; activo?: boolean } & Record<string, string | number | boolean | null | undefined>;

/** Puerto de persistencia de los catálogos, dirigido por `CATALOGS`. */
export abstract class CatalogosRepository {
  abstract list(name: CatalogName, onlyActive: boolean): Promise<CatalogItem[]>;
  abstract find(name: CatalogName, id: number): Promise<CatalogItem | null>;
  abstract create(name: CatalogName, values: CatalogValues): Promise<number>;
  abstract update(name: CatalogName, id: number, values: CatalogValues): Promise<void>;
}

@Injectable()
export class KnexCatalogosRepository extends CatalogosRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(name: CatalogName, onlyActive: boolean): Promise<CatalogItem[]> {
    const definition: CatalogDefinition = CATALOGS[name];
    const query = this.connection.current()(definition.table).orderBy(definition.nameColumn);
    if (onlyActive && definition.activeColumn) query.where(definition.activeColumn, 1);
    return (await query).map((row) => toItem(definition, row));
  }

  async find(name: CatalogName, id: number): Promise<CatalogItem | null> {
    const definition: CatalogDefinition = CATALOGS[name];
    const row = await this.connection.current()(definition.table).where(definition.idColumn, id).first();
    return row ? toItem(definition, row) : null;
  }

  async create(name: CatalogName, values: CatalogValues): Promise<number> {
    const definition: CatalogDefinition = CATALOGS[name];
    const [id] = await this.connection.current()(definition.table).insert(toColumns(definition, values));
    return id;
  }

  async update(name: CatalogName, id: number, values: CatalogValues): Promise<void> {
    const definition: CatalogDefinition = CATALOGS[name];
    const columns = toColumns(definition, values);
    if (Object.keys(columns).length === 0) return;
    await this.connection.current()(definition.table).where(definition.idColumn, id).update(columns);
  }
}

function toItem(definition: CatalogDefinition, row: Record<string, unknown>): CatalogItem {
  const item: CatalogItem = {
    id: row[definition.idColumn] as number,
    nombre: row[definition.nameColumn] as string,
    activo: definition.activeColumn ? row[definition.activeColumn] === 1 : true,
  };
  for (const field of definition.fields) {
    const value = row[field.column];
    item[field.key] = field.kind === 'bool' ? value === 1 : ((value ?? null) as string | number | null);
  }
  return item;
}

function toColumns(definition: CatalogDefinition, values: CatalogValues): Record<string, unknown> {
  const columns: Record<string, unknown> = {};
  if (values.nombre !== undefined) columns[definition.nameColumn] = values.nombre;
  if (values.activo !== undefined && definition.activeColumn) columns[definition.activeColumn] = values.activo ? 1 : 0;
  for (const field of definition.fields) {
    const value = values[field.key];
    if (value === undefined) continue;
    columns[field.column] = field.kind === 'bool' ? (value ? 1 : 0) : value;
  }
  return columns;
}
