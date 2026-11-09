/** El parámetro `next` solo puede apuntar a una ruta interna (evita redirecciones a otros sitios). */
export function safeNextPath(next: unknown): string | undefined {
  if (typeof next !== 'string') return undefined;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return undefined;
  return next;
}
