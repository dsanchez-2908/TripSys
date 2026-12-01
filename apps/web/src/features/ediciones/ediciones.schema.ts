import { z } from 'zod';
import { CONSULTAS_MODOS } from '../../api/propuestas';

const idString = (message: string) => z.string().regex(/^\d+$/, message);
const isoDate = (message: string) => z.string().regex(/^\d{4}-\d{2}-\d{2}$/, message);
const optionalIsoDate = z.string().refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Fecha inválida');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usá el formato HH:mm');
const optionalText = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const integer = (message: string) => z.string().regex(/^\d+$/, message);

export const edicionSchema = z
  .object({
    propuestaId: idString('Elegí la propuesta'),
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(200, 'Máximo 200 caracteres'),
    inicio: isoDate('Ingresá la fecha de inicio'),
    fin: isoDate('Ingresá la fecha de fin'),
    modalidadId: idString('Elegí la modalidad'),
    cupoMaximo: z
      .string()
      .trim()
      .refine((value) => value === '' || /^\d+$/.test(value), 'Ingresá un número entero (0 o más) o dejalo vacío'),
    listaEspera: z.boolean(),
    inscripcionDesde: isoDate('Ingresá la apertura de inscripción'),
    inscripcionHasta: isoDate('Ingresá el cierre de inscripción'),
    requisitos: optionalText(4000),
    requisitosBeca: optionalText(4000),
    // Vacío = «Igual que la propuesta» (se envía null).
    consultas: z.enum(['', ...CONSULTAS_MODOS]),
  })
  .superRefine((value, ctx) => {
    if (value.inicio && value.fin && value.fin < value.inicio) {
      ctx.addIssue({ code: 'custom', path: ['fin'], message: 'El fin no puede ser anterior al inicio' });
    }
    if (value.inscripcionDesde && value.inscripcionHasta && value.inscripcionHasta < value.inscripcionDesde) {
      ctx.addIssue({
        code: 'custom',
        path: ['inscripcionHasta'],
        message: 'El cierre no puede ser anterior a la apertura',
      });
    }
    if (value.inscripcionDesde && value.fin && value.inscripcionDesde > value.fin) {
      ctx.addIssue({
        code: 'custom',
        path: ['inscripcionDesde'],
        message: 'La inscripción debe abrir antes de que termine la edición',
      });
    }
  });

export const ofertaSchema = z
  .object({
    componenteId: idString('Elegí el componente'),
    inicio: optionalIsoDate,
    fin: optionalIsoDate,
    cupoMaximo: integer('Ingresá el cupo (0 o más)'),
    listaEspera: z.boolean(),
    requisitos: optionalText(4000),
    activo: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.inicio && value.fin && value.fin < value.inicio) {
      ctx.addIssue({ code: 'custom', path: ['fin'], message: 'El fin no puede ser anterior al inicio' });
    }
  });

const claseBaseSchema = z
  .object({
    profesorId: idString('Elegí el docente'),
    ofertaId: z.string(),
    numero: z.string().refine((value) => value === '' || /^[1-9]\d*$/.test(value), 'Ingresá un número mayor a cero'),
    fecha: isoDate('Ingresá la fecha de la clase'),
    horaInicio: time,
    horaFin: time,
    tema: optionalText(200),
    lugar: optionalText(200),
  })
  .superRefine((value, ctx) => {
    if (value.horaInicio && value.horaFin && value.horaFin <= value.horaInicio) {
      ctx.addIssue({ code: 'custom', path: ['horaFin'], message: 'La hora de fin debe ser posterior al inicio' });
    }
  });

/** Aparte del resto de la clase para que sus errores se vean junto con los de los demás campos. */
const claseLinksSchema = z
  .object({
    esVirtual: z.boolean(),
    linkProfesor: optionalText(500),
    linkAlumnos: optionalText(500),
  })
  .superRefine((value, ctx) => {
    if (!value.esVirtual) return;
    const links = [
      { path: 'linkProfesor', label: 'el profesor' },
      { path: 'linkAlumnos', label: 'los alumnos' },
    ] as const;
    for (const { path, label } of links) {
      const link = value[path];
      if (link === '') {
        ctx.addIssue({
          code: 'custom',
          path: [path],
          message: `Ingresá el link de la videollamada para ${label}`,
        });
      } else if (!isHttpsLink(link)) {
        ctx.addIssue({
          code: 'custom',
          path: [path],
          message: 'El link tiene que ser una dirección válida que empiece con https://',
        });
      }
    }
  });

export const claseSchema = z.intersection(claseBaseSchema, claseLinksSchema);

/** Link de videollamada: solo `https://`. */
export function isHttpsLink(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:' && /^https:\/\/\S+$/i.test(value);
  } catch {
    return false;
  }
}
