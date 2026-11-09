/** DATETIME de la BD (UTC, `yyyy-MM-dd HH:mm:ss`) ⇄ Date. */
export function fromDbDateTime(value: string | null | undefined): Date | null {
  if (!value) return null;
  return new Date(`${value.replace(' ', 'T')}Z`);
}

export function toDbDateTime(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

export function toIso(value: string | null | undefined): string | null {
  return fromDbDateTime(value)?.toISOString() ?? null;
}
