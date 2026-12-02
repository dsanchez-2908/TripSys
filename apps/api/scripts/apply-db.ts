import { envSchema } from '../src/config/env.schema.js';
import { PasswordHasher } from '../src/auth/password-hasher.js';
import { applySqlScripts, openScriptConnection } from './db-apply.js';
import { seedDemoData } from './seed-demo.js';
import { seedInitialUsers } from './seed-users.js';

// Uso: pnpm db:apply [--test] [--sin-demo] [--env=.env.railway]
// --test aplica sobre <DB_NAME>_test (la base de los e2e); --env elige otro archivo de configuración (por defecto .env).
const envArg = process.argv.find((arg) => arg.startsWith('--env='));
process.loadEnvFile(envArg ? envArg.slice('--env='.length) : '.env');

const env = envSchema
  .pick({ DB_HOST: true, DB_PORT: true, DB_USER: true, DB_PASSWORD: true, DB_NAME: true, PASSWORD_HASH_ITERATIONS: true })
  .parse(process.env);
const databaseName = process.argv.includes('--test') ? `${env.DB_NAME}_test` : env.DB_NAME;
const provisionalPassword = process.env.SEED_PROVISIONAL_PASSWORD;

if (!provisionalPassword) {
  throw new Error('Definí SEED_PROVISIONAL_PASSWORD en .env (clave provisoria de los usuarios iniciales).');
}

const connection = openScriptConnection({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: databaseName,
});

try {
  await applySqlScripts(connection, databaseName);
  await seedInitialUsers(connection, provisionalPassword, new PasswordHasher(env.PASSWORD_HASH_ITERATIONS));
  if (!process.argv.includes('--test') && !process.argv.includes('--sin-demo')) {
    await seedDemoData(connection, new PasswordHasher(env.PASSWORD_HASH_ITERATIONS), provisionalPassword);
  }
  console.log(`Base "${databaseName}" lista.`);
} finally {
  await connection.destroy();
}
