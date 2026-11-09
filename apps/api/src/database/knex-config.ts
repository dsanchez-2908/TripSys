import type { Knex } from 'knex';

type DatabaseSettings = {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
};

/** Única definición de conexión: la usan el módulo Nest, el aplicador de scripts y los tests. */
export function buildKnexConfig(settings: DatabaseSettings): Knex.Config {
  return {
    client: 'mysql2',
    connection: {
      ...settings,
      charset: 'utf8mb4',
      // Fechas y horas viajan como texto: el dominio decide la zona (America/Argentina/Buenos_Aires).
      dateStrings: true,
      decimalNumbers: true,
      timezone: 'Z',
    },
    pool: {
      min: 0,
      max: 10,
      // Todo DATETIME se guarda y se lee en UTC; las fechas de negocio (DATE) viajan como yyyy-MM-dd.
      afterCreate: (
        connection: { query: (sql: string, done: (error: Error | null) => void) => void },
        done: (error: Error | null, connection: unknown) => void,
      ) => connection.query("SET time_zone = '+00:00'", (error) => done(error, connection)),
    },
  };
}
