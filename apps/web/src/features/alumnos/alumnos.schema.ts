import { z } from 'zod';

const required = (label: string, max = 100) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(max, `Máximo ${max} caracteres`);
const optional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const optionalEmail = z
  .string()
  .trim()
  .max(200, 'Máximo 200 caracteres')
  .refine((value) => value === '' || z.email().safeParse(value).success, 'Email inválido');
const requiredEmail = z
  .string()
  .trim()
  .min(1, 'El email es obligatorio')
  .max(200, 'Máximo 200 caracteres')
  .pipe(z.email('Email inválido'));
const dni = z
  .string()
  .trim()
  .min(6, 'El DNI debe tener al menos 6 caracteres')
  .max(20, 'Máximo 20 caracteres');

export const createAlumnoSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      /^[\p{L}\d._@-]{3,100}$/u,
      'Usá de 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @',
    ),
  provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria'),
  nombre: required('El nombre'),
  apellido: required('El apellido'),
  dni,
  email: requiredEmail,
});

export const personalSchema = z.object({
  nombre: required('El nombre'),
  apellido: required('El apellido'),
  dni,
  nacimiento: z.string().refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Fecha inválida'),
  nacionalidad: optional(60),
  genero: optional(30),
});

export const contactSchema = z.object({
  email: optionalEmail,
  telefono: optional(40),
  domicilio: optional(200),
  localidad: optional(100),
  provincia: optional(100),
  pais: optional(100),
});

export const perfilSchema = z.object({
  institucion: optional(200),
  carrera: optional(200),
  estadoAvance: optional(100),
  estudiosPrevios: optional(4000),
  experienciaLaboral: optional(4000),
  intereses: optional(4000),
  otrosDatos: optional(4000),
});

export const novedadSchema = z.object({ texto: required('El comentario', 4000) });

export const GENERO_OPTIONS = ['Femenino', 'Masculino', 'No binario', 'Otro', 'Prefiero no decirlo'];
