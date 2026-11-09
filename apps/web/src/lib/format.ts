const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const LOCALE = 'es-AR';

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateTimeParts = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const moneyFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'ARS' });

const EMPTY = '—';

function partsOf(value: string): Record<string, string> | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Object.fromEntries(dateTimeParts.formatToParts(date).map((p) => [p.type, p.value]));
}

/** `yyyy-MM-dd` o ISO 8601 → `dd/MM/yyyy` (zona horaria de Buenos Aires para los ISO). */
export function formatDate(value: string | null | undefined): string {
  if (!value) return EMPTY;
  const dateOnly = DATE_ONLY.exec(value);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const parts = partsOf(value);
  return parts ? `${parts.day}/${parts.month}/${parts.year}` : EMPTY;
}

/** ISO 8601 → `dd/MM/yyyy HH:mm` en hora de Buenos Aires. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return EMPTY;
  const parts = partsOf(value);
  return parts ? `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}` : EMPTY;
}

/** Importe en pesos argentinos (`$ 1.234,50`). */
export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? EMPTY : moneyFormat.format(value);
}

/** Fecha de hoy en Buenos Aires: "jueves, 6 de noviembre de 2026". */
export function formatLongToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
}

/** Saludo según la hora de Buenos Aires. */
export function greetingFor(now: Date = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      hour: '2-digit',
      hourCycle: 'h23',
    }).format(now),
  );
  if (hour < 12) return 'Buenos días';
  return hour < 20 ? 'Buenas tardes' : 'Buenas noches';
}

/** Iniciales (máximo dos) para avatares. */
export function initialsOf(...names: (string | null | undefined)[]): string {
  return names
    .flatMap((name) => (name ?? '').trim().split(/\s+/))
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}
