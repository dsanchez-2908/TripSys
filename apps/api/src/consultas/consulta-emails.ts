import type { EmailMessage } from '../notifications/email.js';
import type { ConsultaModo } from './consulta.domain.js';
import type { Consulta } from './consultas.repository.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const wrap = (title: string, body: string, link: string, label: string): string =>
  `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${escape(title)}</h2>
${body}
<p style="margin:20px 0"><a href="${escape(link)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">${escape(label)}</a></p>
</div>`;

/** Aviso a Administración/Supervisión: un alumno hizo una consulta sobre una propuesta. */
export function buildConsultaNuevaEmail(consulta: Consulta, link: string, recipients: string[]): EmailMessage {
  const subject = `Nueva consulta · ${consulta.propuesta} · ${consulta.alumno}`;
  const text = `${consulta.alumno} consultó sobre ${consulta.propuesta} · ${consulta.edicion}:\n\n${consulta.pregunta}\n\nRespondela desde el sistema:\n${link}`;
  const html = wrap(
    'Nueva consulta de un alumno',
    `<p><b>${escape(consulta.alumno)}</b> consultó sobre <b>${escape(consulta.propuesta)}</b> · ${escape(consulta.edicion)}:</p>
<p style="white-space:pre-wrap;border-left:3px solid #0061b2;padding-left:12px">${escape(consulta.pregunta)}</p>`,
    link,
    'Responder la consulta',
  );
  return { to: recipients, subject, text, html };
}

/** Respuesta al alumno; si las consultas son públicas se le avisa que otros alumnos la pueden leer. */
export function buildConsultaRespondidaEmail(consulta: Consulta, link: string, recipient: string, modo: ConsultaModo): EmailMessage {
  const subject = `Respondimos tu consulta sobre ${consulta.propuesta}`;
  const publica = modo === 'PUBLICAS' ? '\n\nLas consultas de esta propuesta son públicas: otros alumnos pueden ver tu pregunta y esta respuesta.' : '';
  const text = `Hola ${consulta.alumnoNombre}:\n\nTu consulta:\n${consulta.pregunta}\n\nRespuesta:\n${consulta.respuesta ?? ''}${publica}\n\nVerla en el portal:\n${link}`;
  const html = wrap(
    'Respondimos tu consulta',
    `<p style="color:#55534e;margin:0">Tu consulta sobre <b>${escape(consulta.propuesta)}</b> · ${escape(consulta.edicion)}</p>
<p style="white-space:pre-wrap;margin:2px 0 12px">${escape(consulta.pregunta)}</p>
<p style="color:#55534e;margin:0">Respuesta</p>
<p style="white-space:pre-wrap;margin:2px 0 12px;border-left:3px solid #0061b2;padding-left:12px">${escape(consulta.respuesta ?? '')}</p>
${modo === 'PUBLICAS' ? '<p style="color:#55534e;font-size:12px">Las consultas de esta propuesta son públicas: otros alumnos pueden ver tu pregunta y esta respuesta.</p>' : ''}`,
    link,
    'Ver en mi portal',
  );
  return { to: [recipient], subject, text, html };
}
