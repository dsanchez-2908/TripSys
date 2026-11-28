import type { Pago } from './pagos.repository.js';

const COLUMNS: Array<[string, (pago: Pago) => string | number]> = [
  ['Fecha de pago', (pago) => pago.fecha],
  ['Alumno', (pago) => pago.alumno],
  ['DNI', (pago) => pago.dni],
  ['Propuesta', (pago) => pago.propuesta],
  ['Edición', (pago) => pago.edicion],
  ['Concepto', (pago) => pago.concepto ?? ''],
  ['Medio de pago', (pago) => pago.medioPago],
  ['Importe', (pago) => pago.importe],
  ['Estado', (pago) => pago.estado],
  ['Origen', (pago) => (pago.registradoManual ? 'Registrado en persona' : 'Informado por el alumno')],
  ['Solicita factura', (pago) => (pago.solicitaFactura ? 'Sí' : 'No')],
  ['Estado de la factura', (pago) => pago.facturaEstado ?? ''],
  ['Validado por', (pago) => pago.validadoPor ?? ''],
  ['Validado el', (pago) => pago.validacionAt ?? ''],
  ['Motivo de rechazo', (pago) => pago.motivoRechazo ?? ''],
];

function cell(value: string | number): string {
  const text = String(value);
  // Evita que Excel interprete el texto como una fórmula.
  const safe = /^[=+\-@]/.test(text) && typeof value === 'string' ? `'${text}` : text;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** CSV para Excel en español (separador `;`, con BOM para respetar los acentos). */
export function pagosToCsv(pagos: Pago[]): string {
  const lines = [COLUMNS.map(([title]) => title).join(';'), ...pagos.map((pago) => COLUMNS.map(([, read]) => cell(read(pago))).join(';'))];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
