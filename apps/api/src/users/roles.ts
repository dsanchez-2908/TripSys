export const ROLES = ['ADMINISTRADOR', 'SUPERVISOR', 'ALUMNO', 'PROFESOR', 'CONTADURIA'] as const;

export type Role = (typeof ROLES)[number];

/** Roles internos: los que da de alta el Administrador (los alumnos y profesores nacen con su legajo). */
export const INTERNAL_ROLES = ['ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA'] as const satisfies readonly Role[];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}
