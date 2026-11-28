import { apiFetch } from './http';

/* Recuperación de acceso: endpoints públicos (no hay sesión, por eso `handleSession: false`). */

export type MessageResponse = { message: string };

export type AccessRequestInput = {
  nombre: string;
  contacto: string;
  identificador?: string;
  mensaje?: string;
};

export const requestRecovery = (identifier: string) =>
  apiFetch<MessageResponse>('/auth/recovery/request', {
    method: 'POST',
    body: { identifier },
    handleSession: false,
  });

export const validateRecoveryToken = (token: string) =>
  apiFetch<{ username: string }>(`/auth/recovery/validate?token=${encodeURIComponent(token)}`, {
    handleSession: false,
  });

export const resetPassword = (token: string, newPassword: string) =>
  apiFetch<void>('/auth/recovery/reset', {
    method: 'POST',
    body: { token, newPassword },
    handleSession: false,
  });

export const requestAccessHelp = (input: AccessRequestInput) =>
  apiFetch<MessageResponse>('/auth/access-request', {
    method: 'POST',
    body: input,
    handleSession: false,
  });
