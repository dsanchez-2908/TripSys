import type { EmailMessage } from '../notifications/email.js';
import type { BecaAplicaA } from '../propuestas/arancel.domain.js';
import type { SolicitudBeca } from './becas.repository.js';

const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const money = (value: number): string => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(value);

const APLICA_A_TEXT: Record<BecaAplicaA, string> = {
  TODO: 'todos los pagos pendientes',
  MATRICULA: 'la matrícula',
  CUOTAS: 'las cuotas',
};

/** Descuento en lenguaje natural: "50% sobre las cuotas", "$ 20.000,00 sobre todos los pagos pendientes". */
export function describeDiscount(beca: Pick<SolicitudBeca, 'porcentaje' | 'monto' | 'aplicaA'>): string {
  const amount = beca.porcentaje !== null ? `${beca.porcentaje}%` : money(beca.monto ?? 0);
  return `${amount} sobre ${APLICA_A_TEXT[beca.aplicaA ?? 'TODO']}`;
}

const wrap = (title: string, body: string, link: string, label: string): string =>
  `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${escape(title)}</h2>
${body}
<p style="margin:20px 0"><a href="${escape(link)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">${escape(label)}</a></p>
</div>`;

/** Aviso a quienes evalúan: un alumno pidió una beca. */
export function buildBecaSolicitadaEmail(solicitud: SolicitudBeca, link: string, recipients: string[]): EmailMessage {
  const subject = `Nueva solicitud de beca · ${solicitud.alumno} · ${solicitud.propuesta}`;
  const text = `${solicitud.alumno} (DNI ${solicitud.alumnoDni}) solicitó una beca para ${solicitud.propuesta} · ${solicitud.edicion}.\n\nRequisitos: ${solicitud.requisitos ?? '—'}\nLo que informó: ${solicitud.descripcion}\n\nEvaluala desde el sistema:\n${link}`;
  const html = wrap(
    'Nueva solicitud de beca',
    `<p><b>${escape(solicitud.alumno)}</b> (DNI ${escape(solicitud.alumnoDni)}) pidió una beca para <b>${escape(solicitud.propuesta)}</b> · ${escape(solicitud.edicion)}.</p>
<p style="color:#55534e;margin:0">Requisitos</p><p style="margin:2px 0 12px;white-space:pre-wrap">${escape(solicitud.requisitos ?? '—')}</p>
<p style="color:#55534e;margin:0">Lo que informó el alumno</p><p style="margin:2px 0 12px;white-space:pre-wrap">${escape(solicitud.descripcion)}</p>`,
    link,
    'Evaluar la solicitud',
  );
  return { to: recipients, subject, text, html };
}

/** Respuesta al alumno: aprobada (con el descuento) o rechazada (con el motivo). */
export function buildBecaResueltaEmail(solicitud: SolicitudBeca, link: string, recipient: string, sinPago: boolean): EmailMessage {
  const approved = solicitud.estado === 'APROBADA';
  const subject = approved ? `Tu beca de ${solicitud.propuesta} fue aprobada` : `Tu solicitud de beca de ${solicitud.propuesta} fue rechazada`;
  const discount = approved ? describeDiscount(solicitud) : '';
  const next = approved
    ? sinPago
      ? 'Con este descuento no tenés nada que pagar: tu inscripción ya está confirmada.'
      : 'Los importes con el descuento ya figuran en "Mis pagos". Podés informar tu pago desde el portal.'
    : 'Tu vacante sigue reservada: podés informar el pago completo desde el portal dentro del plazo de reserva.';
  const text = approved
    ? `Hola ${solicitud.alumno}:\n\nTu solicitud de beca para ${solicitud.propuesta} · ${solicitud.edicion} fue APROBADA.\nDescuento: ${discount}${solicitud.motivo ? `\nObservación: ${solicitud.motivo}` : ''}\n\n${next}\n${link}`
    : `Hola ${solicitud.alumno}:\n\nTu solicitud de beca para ${solicitud.propuesta} · ${solicitud.edicion} fue RECHAZADA.\nMotivo: ${solicitud.motivo ?? '—'}\n\n${next}\n${link}`;
  const body = approved
    ? `<p>Tu solicitud de beca para <b>${escape(solicitud.propuesta)}</b> · ${escape(solicitud.edicion)} fue <b>aprobada</b>.</p><p><b>Descuento:</b> ${escape(discount)}</p>${solicitud.motivo ? `<p><b>Observación:</b> ${escape(solicitud.motivo)}</p>` : ''}<p>${escape(next)}</p>`
    : `<p>Tu solicitud de beca para <b>${escape(solicitud.propuesta)}</b> · ${escape(solicitud.edicion)} fue <b>rechazada</b>.</p><p><b>Motivo:</b> ${escape(solicitud.motivo ?? '—')}</p><p>${escape(next)}</p>`;
  return { to: [recipient], subject, text, html: wrap(approved ? 'Tu beca fue aprobada' : 'Tu solicitud de beca fue rechazada', body, link, 'Ir a mi portal') };
}
