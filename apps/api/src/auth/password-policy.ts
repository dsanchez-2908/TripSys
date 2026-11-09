export type PasswordPolicy = {
  minLength: number;
  requireUppercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
};

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 10,
  requireUppercase: true,
  requireNumber: true,
  requireSpecial: true,
};

/** Devuelve los incumplimientos de la política (vacío = clave válida). Dominio puro, sin BD. */
export function passwordViolations(policy: PasswordPolicy, password: string): string[] {
  const violations: string[] = [];
  if (password.length < policy.minLength) {
    violations.push(`La clave debe tener al menos ${policy.minLength} caracteres`);
  }
  if (policy.requireUppercase && !/\p{Lu}/u.test(password)) {
    violations.push('La clave debe incluir al menos una mayúscula');
  }
  if (policy.requireNumber && !/\d/.test(password)) {
    violations.push('La clave debe incluir al menos un número');
  }
  if (policy.requireSpecial && !/[^\p{L}\d\s]/u.test(password)) {
    violations.push('La clave debe incluir al menos un carácter especial');
  }
  return violations;
}
