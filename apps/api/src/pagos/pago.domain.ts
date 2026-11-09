import { BadRequestException } from '@nestjs/common';

export const PAGO_ESTADOS = ['PENDIENTE', 'APROBADO', 'RECHAZADO'] as const;
export type PagoEstado = (typeof PAGO_ESTADOS)[number];

export const DOCUMENT_TYPES = ['CUIT', 'CUIL', 'DNI'] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

/** Dígito verificador de CUIT/CUIL (módulo 11 con los pesos oficiales). */
export function isValidCuit(value: string): boolean {
  if (!/^\d{11}$/.test(value)) return false;
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((total, weight, index) => total + weight * Number(value[index]), 0);
  const remainder = 11 - (sum % 11);
  const expected = remainder === 11 ? 0 : remainder === 10 ? 9 : remainder;
  return expected === Number(value[10]);
}

export type FacturaData = {
  tipoComprobante: string | null;
  razonSocial: string;
  tipoDocumento: DocumentType;
  numeroDocumento: string;
  condicionFiscalId: number | null;
  domicilioFiscal: string | null;
  emailFacturacion: string | null;
};

/** Datos mínimos para la solicitud de factura: titular, documento válido y, si hace falta, domicilio. */
export function assertValidFacturaData(data: FacturaData): void {
  const problems: string[] = [];
  const digits = data.numeroDocumento.replace(/[\s.-]/g, '');
  if (data.razonSocial.trim() === '') problems.push('Indicá la razón social o el nombre del titular');
  if (data.tipoDocumento === 'DNI') {
    if (!/^\d{7,8}$/.test(digits)) problems.push('El DNI debe tener 7 u 8 dígitos');
  } else if (!isValidCuit(digits)) {
    problems.push(`El ${data.tipoDocumento} no es válido (11 dígitos con dígito verificador)`);
  }
  if (problems.length > 0) throw new BadRequestException(problems);
}

export function normalizeDocument(value: string): string {
  return value.replace(/[\s.-]/g, '');
}

/** Un pago solo se valida (aprobar o rechazar) una vez, mientras está pendiente. */
export function canValidate(estado: PagoEstado): boolean {
  return estado === 'PENDIENTE';
}
