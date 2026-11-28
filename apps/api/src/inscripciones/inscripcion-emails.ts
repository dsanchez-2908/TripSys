import type { EmailMessage } from '../notifications/email.js';
import type { Inscripcion } from './inscripciones.repository.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const dateTime = (iso: string): string =>
  new Intl.DateTimeFormat('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));

/**
 * Aviso al alumno al que se le liberó un lugar desde la lista de espera: si la edición tiene arancel
 * debe pagar (dentro del plazo de la reserva); si es gratuita ya quedó inscripto.
 */
export function buildVacanteEmail(inscripcion: Inscripcion, link: string, recipient: string): EmailMessage {
  const confirmed = inscripcion.estado === 'CONFIRMADA';
  const subject = confirmed
    ? `Quedaste inscripto/a en ${inscripcion.propuesta}`
    : `Se abrió una vacante en ${inscripcion.propuesta}: informá tu pago`;
  const beca = inscripcion.solicitudBeca?.estado === 'PENDIENTE';
  const next = confirmed
    ? 'Tu inscripción ya está confirmada: no tenés que hacer nada más.'
    : beca
      ? 'Tu vacante quedó reservada mientras se evalúa tu solicitud de beca. Te vamos a avisar apenas se resuelva.'
      : inscripcion.reservaVence
        ? `Tenés hasta el ${dateTime(inscripcion.reservaVence)} para informar el pago desde tu portal. Pasado ese plazo la vacante pasa a la siguiente persona de la lista.`
        : 'Informá el pago desde tu portal para confirmar la inscripción.';
  const intro = `Estabas en la lista de espera de ${inscripcion.propuesta} · ${inscripcion.edicion} y se liberó un lugar.`;
  const text = `Hola ${inscripcion.alumno}:\n\n${intro}\n${next}\n\nIngresá a tu portal:\n${link}`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${escape(confirmed ? 'Quedaste inscripto/a' : 'Se abrió una vacante')}</h2>
<p>${escape(intro)}</p>
<p><b>${escape(next)}</b></p>
<p style="margin:20px 0"><a href="${escape(link)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">${escape(confirmed ? 'Ir a mi portal' : 'Informar mi pago')}</a></p>
</div>`;
  return { to: [recipient], subject, text, html };
}
