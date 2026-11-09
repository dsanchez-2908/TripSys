import { PasswordHasher } from '../../src/auth/password-hasher.js';
import { applySqlScripts, openScriptConnection } from '../../scripts/db-apply.js';
import { seedInitialUsers } from '../../scripts/seed-users.js';
import { TEST_ENV, TEST_PROVISIONAL_PASSWORD, loadTestEnv } from './test-env.js';

/** Antes de los e2e: base de pruebas limpia (se recrea en cada corrida) con el seed mínimo. */
export default async function setup(): Promise<void> {
  loadTestEnv();
  const database = process.env.DB_NAME!;
  const connection = openScriptConnection({
    host: process.env.DB_HOST!,
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD ?? '',
    database,
  });
  try {
    await connection.raw(`DROP DATABASE IF EXISTS \`${database}\``);
    await applySqlScripts(connection, database);
    await seedInitialUsers(connection, TEST_PROVISIONAL_PASSWORD, new PasswordHasher(TEST_ENV.PASSWORD_HASH_ITERATIONS));
  } finally {
    await connection.destroy();
  }
}
