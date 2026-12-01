import { z } from 'zod';

export const consultaSchema = z.object({
  pregunta: z
    .string()
    .trim()
    .min(5, 'Escribí tu consulta con un poco más de detalle (mínimo 5 caracteres)')
    .max(2000, 'La consulta puede tener hasta 2000 caracteres'),
});
