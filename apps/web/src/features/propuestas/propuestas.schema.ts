import { z } from 'zod';
import { ARANCEL_TIPOS, type ArancelInput, type ArancelTipo, CONSULTAS_MODOS } from '../../api/propuestas';
import { isDecimal, parseDecimal } from '../../lib/forms';

const idString = (message: string) => z.string().regex(/^\d+$/, message);
const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);

export const propuestaSchema = z.object({
  codigo: z.string().trim().min(1, 'El código es obligatorio').max(30, 'Máximo 30 caracteres'),
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
  descripcion: optionalText(4000),
  tipoId: idString('Elegí el tipo'),
  modalidadId: idString('Elegí la modalidad'),
  duracionId: idString('Elegí la duración'),
  modoInscripcion: z.enum(['CERRADA', 'FLEXIBLE']),
  requiereAsistencia: z.boolean(),
  requisitos: optionalText(4000),
  requisitosBeca: optionalText(4000),
  consultas: z.enum(CONSULTAS_MODOS),
  activa: z.boolean(),
});

export const componenteSchema = z.object({
  nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
  descripcion: optionalText(4000),
  obligatorio: z.boolean(),
  orden: z.string().regex(/^\d+$/, 'Ingresá un número entero (0 o más)'),
  activo: z.boolean(),
});

const money = z.string().refine((value) => value.trim() === '' || isDecimal(value), 'Ingresá un importe válido');

export const arancelSchema = z
  .object({
    tipo: z.enum(ARANCEL_TIPOS),
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(150, 'Máximo 150 caracteres'),
    importeMatricula: money,
    importeUnico: money,
    cantidadCuotas: z.string().refine((value) => value.trim() === '' || /^\d+$/.test(value), 'Ingresá un número entero'),
    importeCuota: money,
    diaVencimientoCuota: z
      .string()
      .refine((value) => value.trim() === '' || /^\d+$/.test(value), 'Ingresá un número entero'),
  })
  .superRefine((value, ctx) => {
    const issue = (path: keyof typeof value, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    const amount = (text: string) => (text.trim() === '' ? 0 : parseDecimal(text));
    const cuotas = value.cantidadCuotas.trim() === '' ? 0 : Number(value.cantidadCuotas);
    const day = value.diaVencimientoCuota.trim() === '' ? null : Number(value.diaVencimientoCuota);
    if (value.tipo === 'MATRICULA' && amount(value.importeMatricula) <= 0) {
      issue('importeMatricula', 'Indicá el importe de la matrícula');
    }
    if (value.tipo === 'UNICO' && amount(value.importeUnico) <= 0) {
      issue('importeUnico', 'Indicá el importe del arancel único');
    }
    if (value.tipo === 'CUOTAS') {
      if (cuotas < 1) issue('cantidadCuotas', 'Indicá la cantidad de cuotas');
      if (amount(value.importeCuota) <= 0) issue('importeCuota', 'Indicá el importe de la cuota');
    }
    if (
      value.tipo === 'OTRA' &&
      amount(value.importeMatricula) + amount(value.importeUnico) + amount(value.importeCuota) * cuotas <= 0
    ) {
      issue('importeMatricula', 'Indicá al menos un importe');
    }
    if (day !== null && (day < 1 || day > 28)) {
      issue('diaVencimientoCuota', 'El día de vencimiento debe estar entre 1 y 28');
    }
  });

export type ArancelFormValues = z.infer<typeof arancelSchema>;

/** Qué importes se piden según el tipo de arancel (el resto se envía en cero). */
export const ARANCEL_FIELDS: Record<ArancelTipo, { matricula: boolean; unico: boolean; cuotas: boolean }> = {
  GRATUITA: { matricula: false, unico: false, cuotas: false },
  MATRICULA: { matricula: true, unico: false, cuotas: false },
  UNICO: { matricula: false, unico: true, cuotas: false },
  CUOTAS: { matricula: true, unico: false, cuotas: true },
  OTRA: { matricula: true, unico: true, cuotas: true },
};

export function toArancelInput(values: ArancelFormValues): ArancelInput {
  const fields = ARANCEL_FIELDS[values.tipo];
  const amount = (text: string) => (text.trim() === '' ? 0 : parseDecimal(text));
  return {
    tipo: values.tipo,
    nombre: values.nombre,
    importeMatricula: fields.matricula ? amount(values.importeMatricula) : 0,
    importeUnico: fields.unico ? amount(values.importeUnico) : 0,
    cantidadCuotas: fields.cuotas && values.cantidadCuotas.trim() !== '' ? Number(values.cantidadCuotas) : 0,
    importeCuota: fields.cuotas ? amount(values.importeCuota) : 0,
    diaVencimientoCuota:
      fields.cuotas && values.diaVencimientoCuota.trim() !== '' ? Number(values.diaVencimientoCuota) : null,
  };
}
