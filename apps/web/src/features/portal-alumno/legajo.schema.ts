import { z } from 'zod';
import { todayIso } from '../../lib/schedule';

const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

export const personalSchema = z.object({
  nacimiento: z
    .string()
    .refine((value) => value === '' || value <= todayIso(), 'La fecha de nacimiento no puede ser futura'),
  nacionalidad: text(60),
  genero: text(30),
});

export const contactoSchema = z.object({
  email: text(200).refine(
    (value) => value === '' || z.email().safeParse(value).success,
    'Ingresá un email válido',
  ),
  telefono: text(40),
  domicilio: text(200),
  localidad: text(100),
  provincia: text(100),
  pais: text(100),
});

export const perfilSchema = z.object({
  institucion: text(200),
  carrera: text(200),
  estadoAvance: text(100),
  estudiosPrevios: text(4000),
  experienciaLaboral: text(4000),
  intereses: text(4000),
  otrosDatos: text(4000),
});

/** Los campos vacíos viajan como `null` para limpiar el dato en el API. */
export function emptyToNull<T extends Record<string, string>>(value: T): { [K in keyof T]: string | null } {
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, item.trim() === '' ? null : item.trim()]),
  ) as { [K in keyof T]: string | null };
}

export const GENERO_OPTIONS = ['Femenino', 'Masculino', 'No binario', 'Prefiero no decirlo'];
