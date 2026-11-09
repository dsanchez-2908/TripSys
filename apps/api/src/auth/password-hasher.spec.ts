import { describe, expect, it } from 'vitest';
import { PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher(1_000);

  it('verifica la clave correcta y rechaza otra', async () => {
    const stored = await hasher.hash('Clave-Segura1');
    expect(await hasher.verify('Clave-Segura1', stored)).toBe(true);
    expect(await hasher.verify('Otra-Clave2', stored)).toBe(false);
  });

  it('no guarda la clave en claro y usa un salt distinto por hash', async () => {
    const first = await hasher.hash('Clave-Segura1');
    const second = await hasher.hash('Clave-Segura1');
    expect(first.hash).not.toContain('Clave');
    expect(first.salt).not.toBe(second.salt);
    expect(first.hash).not.toBe(second.hash);
  });
});
