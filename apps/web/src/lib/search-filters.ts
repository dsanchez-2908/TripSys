/** Helpers para pasar los valores del `AdvancedSearchPanel` (todos texto) a filtros tipados del API. */

export const textOrUndefined = (value: string | undefined): string | undefined => {
  const text = value?.trim();
  return text ? text : undefined;
};

export const numberOrUndefined = (value: string | undefined): number | undefined => {
  const text = value?.trim().replace(',', '.');
  if (!text) return undefined;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/** Tri-estado: `'true'` / `'false'` / vacío (sin filtro). */
export const booleanOrUndefined = (value: string | undefined): boolean | undefined =>
  value === 'true' ? true : value === 'false' ? false : undefined;

/** Un `<select>`/autocomplete de ids guarda el id como texto. */
export const idOrUndefined = (value: string | undefined): number | undefined => {
  const parsed = numberOrUndefined(value);
  return parsed !== undefined && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/** Quita las claves vacías de un filtro (no viajan en la query ni en la query key). */
export function withoutEmpty<T extends Record<string, unknown>>(filter: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(filter).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ) as Partial<T>;
}
