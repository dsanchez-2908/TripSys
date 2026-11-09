import { z } from 'zod';

/** Opciones de ruta para ids numéricos: `/alumnos/12` → `params.id === 12`. */
export const idParams = {
  parse: (raw: { id: string }) => ({ id: z.coerce.number().int().positive().parse(raw.id) }),
  stringify: ({ id }: { id: number }) => ({ id: String(id) }),
};
