import { createHash, randomBytes } from 'node:crypto';

/** Token opaco para el enlace de recuperación; en la BD solo se guarda su hash. */
export function newRecoveryToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashRecoveryToken(token) };
}

export function hashRecoveryToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Límite de pedidos por clave (ruta + IP) en una ventana deslizante. Es un freno básico contra abuso
 * de endpoints públicos; vive en memoria, así que se reinicia con el proceso.
 */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Registra un intento y devuelve `false` si ya superó el límite en la ventana. */
  allow(key: string, now: number): boolean {
    const recent = (this.hits.get(key) ?? []).filter((at) => now - at < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }
}
