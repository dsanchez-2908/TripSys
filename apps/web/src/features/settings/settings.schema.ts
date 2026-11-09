import { z } from 'zod';
import type { SettingType } from '../../api/settings';

const numberSchema = z
  .string()
  .trim()
  .regex(/^-?\d+([.,]\d+)?$/, 'Ingresá un número válido');

const booleanSchema = z.enum(['true', 'false']);

/** Valida el texto de un parámetro según su tipo; devuelve el mensaje de error o `null`. */
export function validateSettingValue(type: SettingType, value: string): string | null {
  const schema = type === 'NUMERO' ? numberSchema : type === 'BOOLEANO' ? booleanSchema : null;
  if (!schema) return null;
  const result = schema.safeParse(value);
  return result.success ? null : (result.error.issues[0]?.message ?? 'Valor inválido');
}

/** El API espera el número con punto decimal. */
export function normalizeSettingValue(type: SettingType, value: string): string {
  return type === 'NUMERO' ? value.trim().replace(',', '.') : value;
}
