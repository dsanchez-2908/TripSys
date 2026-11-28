import type { EmailMessage } from '../notifications/email.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const button = (url: string, label: string): string =>
  `<p style="margin:20px 0"><a href="${escape(url)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">${escape(label)}</a></p>`;

export function buildRecoveryEmail(input: { to: string; nombre: string; username: string; link: string; minutes: number }): EmailMessage {
  const subject = 'Recuperá tu acceso a Tip Travel School';
  const text = `Hola ${input.nombre}:\n\nRecibimos un pedido para recuperar el acceso. Tu usuario es: ${input.username}\n\nPara elegir una clave nueva ingresá a este enlace (vale ${input.minutes} minutos y se usa una sola vez):\n${input.link}\n\nSi no lo pediste vos, ignorá este mensaje: tu clave actual no cambia.`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${escape(subject)}</h2>
<p>Hola ${escape(input.nombre)}:</p>
<p>Recibimos un pedido para recuperar el acceso. Tu usuario es <strong>${escape(input.username)}</strong>.</p>
<p>Para elegir una clave nueva usá este botón (vale ${input.minutes} minutos y se usa una sola vez):</p>
${button(input.link, 'Elegir clave nueva')}
<p style="color:#55534e">Si no lo pediste vos, ignorá este mensaje: tu clave actual no cambia.</p>
</div>`;
  return { to: [input.to], subject, text, html };
}

export function buildAccessRequestEmail(input: { to: string[]; nombre: string; contacto: string; identificador: string | null; mensaje: string | null; url: string }): EmailMessage {
  const subject = `Pedido de ayuda de acceso: ${input.nombre}`;
  const lines = [
    `Nombre: ${input.nombre}`,
    `Contacto: ${input.contacto}`,
    `Usuario o email que informó: ${input.identificador ?? '—'}`,
    `Mensaje: ${input.mensaje ?? '—'}`,
  ];
  const text = `Alguien pidió ayuda para recuperar su acceso:\n\n${lines.join('\n')}\n\nAtendelo desde: ${input.url}`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">Pedido de ayuda de acceso</h2>
<ul>${lines.map((line) => `<li>${escape(line)}</li>`).join('')}</ul>
${button(input.url, 'Atender el pedido')}
</div>`;
  return { to: input.to, subject, text, html };
}
