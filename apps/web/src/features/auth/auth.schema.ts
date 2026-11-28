import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Ingresá tu usuario'),
  password: z.string().min(1, 'Ingresá tu contraseña'),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[\p{L}\d._@-]{3,100}$/u,
      'Usá 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @',
    ),
  password: z.string().min(1, 'Elegí una contraseña'),
  nombre: z.string().trim().min(1, 'Ingresá tu nombre').max(100),
  apellido: z.string().trim().min(1, 'Ingresá tu apellido').max(100),
  dni: z.string().trim().min(6, 'Ingresá tu DNI (6 a 20 caracteres)').max(20),
  email: z.email('Ingresá un email válido').max(200),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Ingresá tu clave actual'),
    newPassword: z.string().min(1, 'Ingresá la clave nueva'),
    confirmPassword: z.string().min(1, 'Repetí la clave nueva'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las claves no coinciden',
  })
  .refine((value) => value.newPassword !== value.currentPassword, {
    path: ['newPassword'],
    message: 'La clave nueva debe ser distinta de la actual',
  });

export const recoveryRequestSchema = z.object({
  identifier: z.string().trim().min(1, 'Ingresá tu usuario o tu email').max(200),
});

export const accessRequestSchema = z.object({
  nombre: z.string().trim().min(1, 'Ingresá tu nombre completo').max(150),
  contacto: z
    .string()
    .trim()
    .min(3, 'Ingresá un email o un teléfono para comunicarnos con vos')
    .max(200),
  identificador: z.string().trim().max(200),
  mensaje: z.string().trim().max(500, 'Máximo 500 caracteres'),
});

export const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(1, 'Ingresá la clave nueva'),
    confirmPassword: z.string().min(1, 'Repetí la clave nueva'),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las claves no coinciden',
  });