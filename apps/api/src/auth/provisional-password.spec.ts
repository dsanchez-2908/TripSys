import { describe, expect, it } from 'vitest';
import { isProvisionalExpired, provisionalDeadline } from './provisional-password.js';

const now = new Date('2026-11-30T12:00:00Z');

describe('plazo de la clave provisoria', () => {
  it('el plazo se calcula en horas desde el alta y 0 significa sin plazo', () => {
    expect(provisionalDeadline(now, 24)?.toISOString()).toBe('2026-12-01T12:00:00.000Z');
    expect(provisionalDeadline(now, 0)).toBeNull();
  });

  it('vence solo si sigue con clave provisoria y pasó la fecha límite', () => {
    const deadline = provisionalDeadline(now, 24);
    expect(isProvisionalExpired(true, deadline, new Date('2026-12-01T11:59:59Z'))).toBe(false);
    expect(isProvisionalExpired(true, deadline, new Date('2026-12-01T12:00:00Z'))).toBe(true);
    expect(isProvisionalExpired(false, deadline, new Date('2026-12-05T00:00:00Z'))).toBe(false);
  });

  it('sin fecha límite nunca vence', () => {
    expect(isProvisionalExpired(true, null, new Date('2030-01-01T00:00:00Z'))).toBe(false);
  });
});
