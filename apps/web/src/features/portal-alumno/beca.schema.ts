import { z } from 'zod';

export const becaSchema = z.object({
  descripcion: z
    .string()
    .trim()
    .min(5, 'Contanos un poco más (mínimo 5 caracteres)')
    .max(2000, 'Máximo 2000 caracteres'),
});
