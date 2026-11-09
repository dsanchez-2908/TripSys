import { z } from 'zod';

const required = (label: string, max = 100) =>
  z.string().trim().min(1, `${label} es obligatorio`).max(max, `Máximo ${max} caracteres`);
const optional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

const email = z.email('Email inválido').max(200, 'Máximo 200 caracteres');

export const profesorLegajoSchema = z.object({
  nombre: required('El nombre'),
  apellido: required('El apellido'),
  dni: optional(20),
  email,
  telefono: optional(40),
  especialidad: optional(150),
});

export const createProfesorSchema = profesorLegajoSchema.extend({
  username: z
    .string()
    .trim()
    .regex(
      /^[\p{L}\d._@-]{3,100}$/u,
      'Usá de 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @',
    ),
  provisionalPassword: z.string().min(1, 'La clave provisoria es obligatoria'),
});
