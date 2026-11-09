import { z } from 'zod';
import { todayIso } from '../../lib/schedule';

export const TIPOS_COMPROBANTE = ['Factura A', 'Factura B', 'Factura C'];
export const TIPOS_DOCUMENTO = ['CUIT', 'CUIL', 'DNI'] as const;
export const COMPROBANTE_EXTENSIONES = ['pdf', 'jpg', 'jpeg', 'png'];

/** Importe escrito por el usuario ("1500", "1.500,50"): coma decimal admitida. */
export function parseImporte(value: string): number {
  const text = value.trim();
  const normalized = text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text;
  return Number(normalized);
}

export const informarPagoSchema = z
  .object({
    cuotaId: z.string().min(1, 'Elegí la cuota que estás pagando'),
    medioPagoId: z.string().min(1, 'Elegí el medio de pago'),
    importe: z
      .string()
      .trim()
      .refine((value) => Number.isFinite(parseImporte(value)) && parseImporte(value) > 0, 'Ingresá un importe mayor a 0'),
    fecha: z
      .string()
      .min(1, 'Ingresá la fecha del pago')
      .refine((value) => value <= todayIso(), 'La fecha no puede ser futura'),
    solicitaFactura: z.enum(['no', 'si']),
    tipoComprobante: z.string(),
    razonSocial: z.string().trim().max(200),
    tipoDocumento: z.enum(TIPOS_DOCUMENTO),
    numeroDocumento: z.string().trim().max(20),
    condicionFiscalId: z.string(),
    domicilioFiscal: z.string().trim().max(250),
    emailFacturacion: z.string().trim().max(200),
  })
  .superRefine((value, context) => {
    if (value.solicitaFactura !== 'si') return;
    if (!value.razonSocial) {
      context.addIssue({ code: 'custom', path: ['razonSocial'], message: 'Indicá la razón social o el nombre del titular' });
    }
    if (!value.numeroDocumento) {
      context.addIssue({ code: 'custom', path: ['numeroDocumento'], message: 'Ingresá el número de documento' });
    }
    if (value.emailFacturacion && !z.email().safeParse(value.emailFacturacion).success) {
      context.addIssue({ code: 'custom', path: ['emailFacturacion'], message: 'Ingresá un email válido' });
    }
  });

export type InformarPagoValues = z.infer<typeof informarPagoSchema>;

/** Error del archivo adjunto (null si está bien o no es obligatorio y no se cargó). */
export function comprobanteError(file: File | null, required: boolean): string | null {
  if (!file) return required ? 'Adjuntá el comprobante de pago' : null;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return COMPROBANTE_EXTENSIONES.includes(extension)
    ? null
    : 'El comprobante debe ser un archivo PDF, JPG o PNG';
}
