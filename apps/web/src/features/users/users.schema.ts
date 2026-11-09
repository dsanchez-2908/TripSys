import { z } from 'zod';

export const INTERNAL_ROLES = ['ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA'] as const;

const requiredName = (label: string) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(100, 'Máximo 100 caracteres');

/** Vacío es válido (el email es opcional); si hay texto, debe ser un email. */
const optionalEmail = z
  .string()
  .trim()
  .max(200, 'Máximo 200 caracteres')
  .refine((value) => value === '' || z.email().safeParse(value).success, 'Email inválido');

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[\p{L}\d._@-]{3,100}$/u,
      'Usá de 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @',
    ),
  nombre: requiredName('El nombre'),
  apellido: requiredName('El apellido'),
  email: optionalEmail,
  role: z.enum(INTERNAL_ROLES, 'Elegí un rol'),
  provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria'),
});

export const editUserSchema = z.object({
  nombre: requiredName('El nombre'),
  apellido: requiredName('El apellido'),
  email: optionalEmail,
});

export const resetPasswordSchema = z.object({
  provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria'),
});

/** El formulario guarda el email vacío como `''`; el API espera `null`. */
export const emailOrNull = (email: string): string | null => email.trim() || null;
