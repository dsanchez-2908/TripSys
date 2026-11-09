export const TEST_PROVISIONAL_PASSWORD = 'Provisoria-1!';
export const TEST_ENV = { PASSWORD_HASH_ITERATIONS: 1000 } as const;

/**
 * Variables de la BD de pruebas: toma el `.env` de desarrollo pero apunta a `<DB_NAME>_test`
 * y baja las iteraciones PBKDF2. Nunca toca la base de desarrollo.
 */
export function loadTestEnv(): void {
  try {
    process.loadEnvFile('.env');
  } catch {
    // En CI las variables vienen del entorno.
  }
  const databaseName = process.env.DB_NAME ?? 'tipsys';
  if (!databaseName.endsWith('_test')) process.env.DB_NAME = `${databaseName}_test`;
  process.env.PASSWORD_HASH_ITERATIONS = String(TEST_ENV.PASSWORD_HASH_ITERATIONS);
  process.env.JWT_SECRET ??= 'test-secret-test-secret-test-secret-123456';
}
