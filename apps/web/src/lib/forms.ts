/** Número decimal escrito por el usuario (coma o punto como separador decimal). */
export function parseDecimal(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

export function isDecimal(value: string): boolean {
  return /^\d+([.,]\d+)?$/.test(value.trim());
}

/** Id elegido en un select: el formulario lo guarda como texto. */
export const toId = (value: string): number => Number(value);

export const emptyToNull = (value: string): string | null => value.trim() || null;
