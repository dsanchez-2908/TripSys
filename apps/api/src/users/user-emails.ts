import type { EmailMessage } from '../notifications/email.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const dateTime = (date: Date): string =>
  new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);

export type ProvisionalEmailInput = {
  to: string;
  nombre: string;
  username: string;
  password: string;
  deadline: Date | null;
  loginUrl: string;
  /** ALTA: usuario nuevo. RESTABLECIMIENTO: Administración restableció la clave. */
  reason: 'ALTA' | 'RESTABLECIMIENTO';
};

/** Aviso de alta (o de clave restablecida) con la clave provisoria y el plazo para elegir la definitiva. */
export function buildProvisionalPasswordEmail(input: ProvisionalEmailInput): EmailMessage {
  const title = input.reason === 'ALTA' ? 'Te dimos de alta en Tip Travel School' : 'Restablecimos tu clave en Tip Travel School';
  const plazo = input.deadline
    ? `Tenés hasta el ${dateTime(input.deadline)} para ingresar y elegir tu clave definitiva. Pasado ese plazo tu usuario se bloquea y tendrás que pedirle a Administración que lo habilite.`
    : 'Al ingresar por primera vez el sistema te va a pedir que elijas tu clave definitiva.';
  const text = `Hola ${input.nombre}:\n\n${title}.\n\nUsuario: ${input.username}\nClave provisoria: ${input.password}\n\n${plazo}\n\nIngresá desde: ${input.loginUrl}`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${escape(title)}</h2>
<p>Hola ${escape(input.nombre)}:</p>
<table style="border-collapse:collapse;margin:12px 0"><tr><td style="padding:4px 16px 4px 0;color:#55534e">Usuario</td><td style="font-weight:600">${escape(input.username)}</td></tr>
<tr><td style="padding:4px 16px 4px 0;color:#55534e">Clave provisoria</td><td style="font-weight:600;font-family:monospace">${escape(input.password)}</td></tr></table>
<p>${escape(plazo)}</p>
<p style="margin:20px 0"><a href="${escape(input.loginUrl)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">Ingresar al sistema</a></p>
</div>`;
  return { to: [input.to], subject: title, text, html };
}
