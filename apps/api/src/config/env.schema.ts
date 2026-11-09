import { z } from 'zod';

/** Variables de entorno de la API. Se validan al arrancar: un valor faltante corta el inicio. */
export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  JWT_EXPIRES_MINUTES: z.coerce.number().int().positive().default(480),
  PASSWORD_HASH_ITERATIONS: z.coerce.number().int().min(1000).default(600_000),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  APP_PUBLIC_URL: z.string().url().default('http://localhost:5173'),
  UPLOADS_PATH: z.string().default('./uploads'),
  SMTP_PASSWORD: z.string().default(''),
  WEB_DIST_PATH: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Configuración inválida (revisar .env):\n${problems.join('\n')}`);
  }
  return result.data;
}
