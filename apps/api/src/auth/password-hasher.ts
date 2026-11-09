import { pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const pbkdf2Async = promisify(pbkdf2);

const DEFAULT_ITERATIONS = 600_000;
const KEY_LENGTH = 32;
const DIGEST = 'sha256';

export type PasswordHash = { hash: string; salt: string; iterations: number };

/** Hash con salt por usuario (PBKDF2-HMAC-SHA256). La clave nunca se guarda en claro ni de forma reversible. */
export class PasswordHasher {
  constructor(private readonly iterations: number = DEFAULT_ITERATIONS) {}

  async hash(password: string): Promise<PasswordHash> {
    const salt = randomBytes(16).toString('hex');
    const derived = await pbkdf2Async(password, salt, this.iterations, KEY_LENGTH, DIGEST);
    return { hash: derived.toString('hex'), salt, iterations: this.iterations };
  }

  async verify(password: string, stored: PasswordHash): Promise<boolean> {
    const derived = await pbkdf2Async(password, stored.salt, stored.iterations, KEY_LENGTH, DIGEST);
    const expected = Buffer.from(stored.hash, 'hex');
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  }
}
