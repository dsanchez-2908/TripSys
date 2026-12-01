import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { arancelSchema } from '../propuestas/propuestas.controller.js';
import type { ArancelRecord } from '../propuestas/propuestas.repository.js';
import { EDICION_ESTADOS } from './edicion.domain.js';
import { CONSULTA_MODOS } from '../consultas/consulta.domain.js';
import type { Clase, Edicion, Oferta } from './ediciones.repository.js';
import { EdicionesService } from './ediciones.service.js';

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable();
const isoDate = z.iso.date();
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Usá el formato HH:mm');
const videoLink = z.preprocess(
  (value) => (value === '' ? null : value),
  z
    .string()
    .trim()
    .max(500)
    .url('Ingresá un link válido')
    .refine((value) => /^https:\/\//i.test(value), 'El link debe empezar con https://')
    .nullable(),
);

const edicionFields = {
  nombre: z.string().trim().min(1).max(200),
  inicio: isoDate,
  fin: isoDate,
  modalidadId: z.number().int().positive(),
  cupoMaximo: z.number().int().min(0).nullable(),
  listaEspera: z.boolean(),
  inscripcionDesde: isoDate,
  inscripcionHasta: isoDate,
  requisitos: nullableText(4000),
  requisitosBeca: nullableText(4000),
  consultas: z.enum(CONSULTA_MODOS).nullable(),
};
const createSchema = z.object({
  propuestaId: z.number().int().positive(),
  ...edicionFields,
  listaEspera: edicionFields.listaEspera.default(true),
  requisitos: edicionFields.requisitos.default(null),
  requisitosBeca: edicionFields.requisitosBeca.default(null),
  cupoMaximo: edicionFields.cupoMaximo.default(null),
  consultas: edicionFields.consultas.default(null),
});
const updateSchema = z.object(edicionFields).partial();
const estadoSchema = z.object({ estado: z.enum(EDICION_ESTADOS) });

const ofertaFields = {
  inicio: isoDate.nullable(),
  fin: isoDate.nullable(),
  cupoMaximo: z.number().int().min(0),
  listaEspera: z.boolean(),
  requisitos: nullableText(4000),
  activo: z.boolean(),
};
const ofertaCreateSchema = z.object({
  componenteId: z.number().int().positive(),
  ...ofertaFields,
  inicio: ofertaFields.inicio.default(null),
  fin: ofertaFields.fin.default(null),
  listaEspera: ofertaFields.listaEspera.default(true),
  requisitos: ofertaFields.requisitos.default(null),
  activo: ofertaFields.activo.default(true),
});
const ofertaUpdateSchema = z.object(ofertaFields).partial();

const claseFields = {
  ofertaId: z.number().int().positive().nullable(),
  profesorId: z.number().int().positive(),
  numero: z.number().int().min(1),
  fecha: isoDate,
  horaInicio: time,
  horaFin: time,
  tema: nullableText(200),
  lugar: nullableText(200),
  esVirtual: z.boolean(),
  linkProfesor: videoLink,
  linkAlumnos: videoLink,
};
const claseCreateSchema = z.object({
  ...claseFields,
  ofertaId: claseFields.ofertaId.default(null),
  numero: claseFields.numero.optional(),
  tema: claseFields.tema.default(null),
  lugar: claseFields.lugar.default(null),
  esVirtual: claseFields.esVirtual.default(false),
  linkProfesor: videoLink.default(null),
  linkAlumnos: videoLink.default(null),
});
const claseUpdateSchema = z.object(claseFields).partial();

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  estado: z.enum(EDICION_ESTADOS).optional(),
});

@Controller('ediciones')
export class EdicionesController {
  constructor(private readonly ediciones: EdicionesService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get()
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Edicion[]> {
    return this.ediciones.list({ search: query.search || undefined, propuestaId: query.propuestaId, estado: query.estado });
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Edicion> {
    return this.ediciones.get(id);
  }

  @Roles('ADMINISTRADOR')
  @Post()
  create(@Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>): Promise<Edicion> {
    return this.ediciones.create(body);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ): Promise<Edicion> {
    return this.ediciones.update(id, body);
  }

  @Roles('ADMINISTRADOR')
  @Put(':id/estado')
  changeState(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(estadoSchema)) body: z.infer<typeof estadoSchema>,
  ): Promise<Edicion> {
    return this.ediciones.changeState(id, body.estado);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/arancel')
  arancel(@Param('id', ParseIntPipe) id: number): Promise<{ propio: ArancelRecord | null; vigente: ArancelRecord | null }> {
    return this.ediciones.getArancel(id);
  }

  @Roles('ADMINISTRADOR')
  @Put(':id/arancel')
  saveArancel(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(arancelSchema)) body: z.infer<typeof arancelSchema>,
  ): Promise<ArancelRecord> {
    return this.ediciones.saveArancel(id, body);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/componentes')
  ofertas(@Param('id', ParseIntPipe) id: number): Promise<Oferta[]> {
    return this.ediciones.listOfertas(id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/componentes')
  addOferta(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(ofertaCreateSchema)) body: z.infer<typeof ofertaCreateSchema>,
  ): Promise<Oferta> {
    return this.ediciones.createOferta(id, body);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id/componentes/:ofertaId')
  updateOferta(
    @Param('id', ParseIntPipe) id: number,
    @Param('ofertaId', ParseIntPipe) ofertaId: number,
    @Body(new ZodValidationPipe(ofertaUpdateSchema)) body: z.infer<typeof ofertaUpdateSchema>,
  ): Promise<Oferta> {
    return this.ediciones.updateOferta(id, ofertaId, body);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/clases')
  clases(@Param('id', ParseIntPipe) id: number): Promise<Clase[]> {
    return this.ediciones.listClases(id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/clases')
  addClase(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(claseCreateSchema)) body: z.infer<typeof claseCreateSchema>,
  ): Promise<Clase> {
    return this.ediciones.createClase(id, body);
  }
}

@Roles('ADMINISTRADOR')
@Controller('clases')
export class ClasesController {
  constructor(private readonly ediciones: EdicionesService) {}

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(claseUpdateSchema)) body: z.infer<typeof claseUpdateSchema>,
  ): Promise<Clase> {
    return this.ediciones.updateClase(id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.ediciones.deleteClase(id);
  }
}
