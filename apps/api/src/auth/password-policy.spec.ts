import { describe, expect, it } from 'vitest';
import { DEFAULT_PASSWORD_POLICY, passwordViolations } from './password-policy.js';

describe('passwordViolations', () => {
  it('acepta una clave que cumple todos los requisitos', () => {
    expect(passwordViolations(DEFAULT_PASSWORD_POLICY, 'Clave-Segura1')).toEqual([]);
  });

  it('informa cada requisito incumplido', () => {
    expect(passwordViolations(DEFAULT_PASSWORD_POLICY, 'corta')).toHaveLength(4);
  });

  it('exige mayúscula, número y carácter especial', () => {
    expect(passwordViolations(DEFAULT_PASSWORD_POLICY, 'clavesegura1!')).toEqual([
      'La clave debe incluir al menos una mayúscula',
    ]);
    expect(passwordViolations(DEFAULT_PASSWORD_POLICY, 'ClaveSegura!!')).toEqual([
      'La clave debe incluir al menos un número',
    ]);
    expect(passwordViolations(DEFAULT_PASSWORD_POLICY, 'ClaveSegura12')).toEqual([
      'La clave debe incluir al menos un carácter especial',
    ]);
  });

  it('respeta una política parametrizada', () => {
    const relaxed = { minLength: 4, requireUppercase: false, requireNumber: false, requireSpecial: false };
    expect(passwordViolations(relaxed, 'abcd')).toEqual([]);
    expect(passwordViolations(relaxed, 'abc')).toHaveLength(1);
  });
});
