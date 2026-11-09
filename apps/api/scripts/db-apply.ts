import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import knex, { type Knex } from 'knex';
import { buildKnexConfig } from '../src/database/knex-config.js';

const DB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db');

export type DatabaseTarget = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

/** Conexión de un solo socket (los `USE` de los scripts deben valer para todo el lote). */
export function openScriptConnection(target: DatabaseTarget): Knex {
  const base = buildKnexConfig({ ...target, database: '' });
  const connection = {
    ...(base.connection as object),
    database: undefined,
    multipleStatements: true,
  };
  return knex({ ...base, connection, pool: { min: 1, max: 1 } });
}

/** Ejecuta db/*.sql en orden numérico. Cada archivo se corta en bloques por las líneas `-- GO`. */
export async function applySqlScripts(connection: Knex, databaseName: string): Promise<void> {
  const files = (await readdir(DB_DIR)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    const content = (await readFile(path.join(DB_DIR, file), 'utf8')).replaceAll('__DB__', databaseName);
    const blocks = content
      .split(/^-- GO\s*$/m)
      .map((block) => block.trim())
      .filter(Boolean);
    for (const block of blocks) await connection.raw(block);
  }
}
