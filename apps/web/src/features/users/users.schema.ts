import { z } from 'zod';

export const INTERNAL_ROLES = ['ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA'] as const;

const requiredName = (label: string) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(100, 'Máximo 100 caracteres');

/** El mail es obligatorio: a ese email llega la clave provisoria. */
const requiredEmail = z
  .string()
  .trim()
  .min(1, 'El email es obligatorio')
  .max(200, 'Máximo 200 caracteres')
  .pipe(z.email('Email inválido'));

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
  email: requiredEmail,
  role: z.enum(INTERNAL_ROLES, 'Elegí un rol'),
  provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria'),
});

export const editUserSchema = z.object({
  nombre: requiredName('El nombre'),
  apellido: requiredName('El apellido'),
  email: requiredEmail,
});
