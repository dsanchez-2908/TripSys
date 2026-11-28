import { describe, expect, it } from 'vitest';
import { hashRecoveryToken, newRecoveryToken, RateLimiter } from './recovery.domain.js';

describe('recovery tokens', () => {
  it('genera tokens distintos y guarda solo su hash', () => {
    const first = newRecoveryToken();
    const second = newRecoveryToken();
    expect(first.token).not.toBe(second.token);
    expect(first.hash).toBe(hashRecoveryToken(first.token));
    expect(first.hash).not.toContain(first.token);
    expect(first.hash).toHaveLength(64);
  });
});

describe('RateLimiter', () => {
  it('bloquea al superar el límite y libera al terminar la ventana', () => {
    const limiter = new RateLimiter(2, 1000);
    expect(limiter.allow('ip', 0)).toBe(true);
    expect(limiter.allow('ip', 10)).toBe(true);
    expect(limiter.allow('ip', 20)).toBe(false);
    expect(limiter.allow('otra', 20)).toBe(true);
    expect(limiter.allow('ip', 1001)).toBe(true);
  });
});
