import type { CookieOptions } from 'express';

export const SESSION_COOKIE = 'tipsys_session';

/** Cookie de sesión: no legible desde JS y no se envía en pedidos de otros sitios. */
export function sessionCookieOptions(secure: boolean, maxAgeMinutes: number): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: maxAgeMinutes * 60_000,
  };
}
