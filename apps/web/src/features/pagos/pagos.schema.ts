import { z } from 'zod';
import { DOCUMENT_TYPES } from '../../api/pagos';
import { isDecimal, parseDecimal } from '../../lib/forms';

const idString = (message: string) => z.string().regex(/^\d+$/, message);

export const manualPagoSchema = z
  .object({
    alumnoId: idString('Elegí un alumno'),
    inscripcionId: idString('Elegí una inscripción'),
    cuotaId: z.string(),
    medioPagoId: idString('Elegí el medio de pago'),
    importe: z
      .string()
      .refine((value) => isDecimal(value) && parseDecimal(value) > 0, 'Ingresá un importe mayor a cero'),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ingresá la fecha del pago'),
    solicitaFactura: z.boolean(),
    tipoComprobante: z.string(),
    razonSocial: z.string().trim().max(200, 'Máximo 200 caracteres'),
    tipoDocumento: z.enum(DOCUMENT_TYPES),
    numeroDocumento: z.string().trim().max(20, 'Máximo 20 caracteres'),
    condicionFiscalId: z.string(),
    domicilioFiscal: z.string().trim().max(250, 'Máximo 250 caracteres'),
    emailFacturacion: z
      .string()
      .trim()
      .refine((value) => value === '' || z.email().safeParse(value).success, 'Email inválido'),
  })
  .superRefine((value, ctx) => {
    if (!value.solicitaFactura) return;
    if (value.razonSocial === '') {
      ctx.addIssue({ code: 'custom', path: ['razonSocial'], message: 'Indicá la razón social o el titular' });
    }
    if (value.numeroDocumento === '') {
      ctx.addIssue({ code: 'custom', path: ['numeroDocumento'], message: 'Indicá el número de documento' });
    }
  });

export const FACTURA_COMPROBANTES = ['Factura A', 'Factura B', 'Factura C'];
