const TIME_ZONE = 'America/Argentina/Buenos_Aires';

/** Hoy en Buenos Aires como `yyyy-MM-dd` (`en-CA` formatea así). */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now);
}

/** Horario de una clase: "18:00 a 20:00" (la API devuelve `HH:mm:ss`). */
export function formatHours(start: string, end: string): string {
  return `${start.slice(0, 5)} a ${end.slice(0, 5)}`;
}

/** `yyyy-MM-dd` → "jueves 6 de noviembre". */
export function formatWeekdayDate(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  const text = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(Date.UTC(year, month - 1, day)));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
