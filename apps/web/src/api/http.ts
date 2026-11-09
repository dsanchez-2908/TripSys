/** Eventos de sesión que el cliente HTTP no sabe resolver solo (la navegación la decide el router). */
export type SessionEvent = 'unauthenticated' | 'password-change-required';

export const PASSWORD_CHANGE_REQUIRED = 'CAMBIO_CLAVE_REQUERIDO';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Mensajes del API unidos con salto de línea; `messages` conserva la lista original. */
    message: string,
    readonly code?: string,
    readonly messages: string[] = [message],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isPasswordChangeRequired(): boolean {
    return this.status === 403 && this.code === PASSWORD_CHANGE_REQUIRED;
  }
}

type ApiRequestInit = Omit<RequestInit, 'body'> & {
  /** Objeto serializable como JSON, o `FormData`. */
  body?: unknown;
  /** Si es `false`, el 401 y el cambio de clave obligatorio no disparan la redirección global. */
  handleSession?: boolean;
};

let sessionHandler: ((event: SessionEvent) => void) | null = null;

/** El router registra acá cómo reaccionar a una sesión vencida o a una clave provisoria. */
export function setSessionHandler(handler: ((event: SessionEvent) => void) | null) {
  sessionHandler = handler;
}

/**
 * Único punto de salida hacia el API (cookie de sesión HttpOnly, por eso `credentials: 'include'`).
 * Una respuesta 204 o sin cuerpo devuelve `undefined`.
 */
export async function apiFetch<T>(path: string, init: ApiRequestInit = {}): Promise<T> {
  const { body, handleSession = true, headers, ...rest } = init;
  const isForm = body instanceof FormData;
  const hasJson = body !== undefined && !isForm;

  const response = await fetch(`/api${path}`, {
    ...rest,
    credentials: 'include',
    headers: { ...(hasJson ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: hasJson ? JSON.stringify(body) : (body as BodyInit | undefined),
  });

  if (!response.ok) {
    const error = await toApiError(response);
    if (handleSession) notifySession(error);
    throw error;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function notifySession(error: ApiError) {
  if (error.status === 401) sessionHandler?.('unauthenticated');
  else if (error.isPasswordChangeRequired) sessionHandler?.('password-change-required');
}

async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  const data = (body ?? {}) as { message?: unknown; code?: unknown };
  const messages = Array.isArray(data.message)
    ? data.message.map(String)
    : typeof data.message === 'string'
      ? [data.message]
      : [`Error ${response.status}`];
  const code = typeof data.code === 'string' ? data.code : undefined;
  return new ApiError(response.status, messages.join('\n'), code, messages);
}
