import type { EmailMessage } from '../notifications/email.js';
import type { Pago, SolicitudFactura } from './pagos.repository.js';

const money = (value: number): string => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(value);
const date = (iso: string): string => iso.split('-').reverse().join('/');
const escape = (value: string): string => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Aviso a Administración/Contaduría de un pago a validar. El enlace lleva al sistema (con login):
 * allí se confirma o rechaza; el enlace por sí solo no aprueba nada.
 */
export function buildPagoPendienteEmail(
  pago: Pago,
  link: string,
  recipients: string[],
  attachment?: { filename: string; content: Buffer },
): EmailMessage {
  const lines = [
    `Alumno: ${pago.alumno} (DNI ${pago.dni})`,
    `Propuesta / edición: ${pago.propuesta} · ${pago.edicion}`,
    `Importe: ${money(pago.importe)}`,
    `Fecha de pago: ${date(pago.fecha)}`,
    `Medio de pago: ${pago.medioPago}`,
    pago.solicitaFactura ? 'Solicita factura: Sí' : 'Solicita factura: No',
  ];
  const text = `Se informó un nuevo pago para validar.\n\n${lines.join('\n')}\n\nRevisalo y confirmá o rechazalo ingresando al sistema (requiere iniciar sesión):\n${link}`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">Nuevo pago para validar</h2>
<table style="border-collapse:collapse;width:100%">${lines
    .map((line) => {
      const [label, ...rest] = line.split(': ');
      return `<tr><td style="padding:6px 0;color:#55534e">${escape(label ?? '')}</td><td style="padding:6px 0;font-weight:500">${escape(rest.join(': '))}</td></tr>`;
    })
    .join('')}</table>
<p style="margin:20px 0"><a href="${escape(link)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">Revisar y validar el pago</a></p>
<p style="color:#55534e;font-size:12px">Para confirmar o rechazar el pago tenés que iniciar sesión en Tip Travel School.${attachment ? ' El comprobante viene adjunto.' : ''}</p>
</div>`;
  return {
    to: recipients,
    subject: `Nuevo pago para validar · ${pago.alumno} · ${pago.propuesta}`,
    text,
    html,
    attachments: attachment ? [attachment] : undefined,
  };
}

export function buildPagoRechazadoEmail(pago: Pago, motivo: string, recipient: string): EmailMessage {
  const text = `Hola ${pago.alumno}:\n\nTu pago de ${money(pago.importe)} del ${date(pago.fecha)} correspondiente a "${pago.propuesta}" fue rechazado.\nMotivo: ${motivo}\n\nPodés volver a informar el pago desde tu portal.`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">Tu pago fue rechazado</h2>
<p>Tu pago de <b>${escape(money(pago.importe))}</b> del ${escape(date(pago.fecha))} correspondiente a <b>${escape(pago.propuesta)}</b> no pudo ser validado.</p>
<p><b>Motivo:</b> ${escape(motivo)}</p>
<p style="color:#55534e">Podés volver a informar el pago desde tu portal.</p></div>`;
  return { to: [recipient], subject: `Tu pago de ${pago.propuesta} fue rechazado`, text, html };
}

export function buildFacturaDisponibleEmail(factura: SolicitudFactura, link: string, recipient: string, replaced: boolean): EmailMessage {
  const subject = replaced ? `Actualizamos tu factura de ${factura.propuesta}` : `Tu factura de ${factura.propuesta} ya está disponible`;
  const text = `Hola ${factura.alumno}:\n\n${replaced ? 'Actualizamos' : 'Ya generamos'} la factura de tu pago de ${money(factura.importe)} del ${date(factura.fechaPago)} (${factura.propuesta} · ${factura.edicion}).\n\nPodés verla y descargarla desde "Mis pagos":\n${link}`;
  const html = `<div style="font-family:Poppins,Arial,sans-serif;color:#0a0a0a;max-width:560px">
<h2 style="color:#0a4c8f;margin:0 0 12px">${replaced ? 'Actualizamos tu factura' : 'Tu factura ya está disponible'}</h2>
<p>${replaced ? 'Actualizamos' : 'Ya generamos'} la factura de tu pago de <b>${escape(money(factura.importe))}</b> del ${escape(date(factura.fechaPago))} correspondiente a <b>${escape(factura.propuesta)}</b> · ${escape(factura.edicion)}.</p>
<p style="margin:20px 0"><a href="${escape(link)}" style="background:#0061b2;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none;font-weight:500">Ver y descargar la factura</a></p>
<p style="color:#55534e;font-size:12px">Ingresá a tu portal, sección Mis pagos.</p></div>`;
  return { to: [recipient], subject, text, html };
}