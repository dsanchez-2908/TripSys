import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { CONSULTA_MODOS } from '../consultas/consulta.domain.js';
import { Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ARANCEL_TIPOS } from './arancel.domain.js';
import type { ArancelRecord, Componente, Propuesta } from './propuestas.repository.js';
import { PropuestasService } from './propuestas.service.js';

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable();

const propuestaBase = {
  codigo: z.string().trim().min(1).max(30),
  nombre: z.string().trim().min(1).max(200),
  descripcion: nullableText(4000),
  tipoId: z.number().int().positive(),
  modalidadId: z.number().int().positive(),
  duracionId: z.number().int().positive(),
  modoInscripcion: z.enum(['CERRADA', 'FLEXIBLE']),
  requiereAsistencia: z.boolean(),
  requisitos: nullableText(4000),
  requisitosBeca: nullableText(4000),
  consultas: z.enum(CONSULTA_MODOS),
  activa: z.boolean(),
};

const createSchema = z.object({
  ...propuestaBase,
  descripcion: propuestaBase.descripcion.default(null),
  requisitos: propuestaBase.requisitos.default(null),
  requisitosBeca: propuestaBase.requisitosBeca.default(null),
  consultas: propuestaBase.consultas.default('DESHABILITADAS'),
  modoInscripcion: propuestaBase.modoInscripcion.default('CERRADA'),
  requiereAsistencia: propuestaBase.requiereAsistencia.default(true),
  activa: propuestaBase.activa.default(true),
});
const updateSchema = z.object(propuestaBase).partial();

const componenteSchema = z.object({
  nombre: z.string().trim().min(1).max(200),
  descripcion: nullableText(4000).default(null),
  obligatorio: z.boolean().default(true),
  orden: z.number().int().min(0).default(0),
  activo: z.boolean().default(true),
});
const componenteUpdateSchema = z
  .object({
    nombre: z.string().trim().min(1).max(200),
    descripcion: nullableText(4000),
    obligatorio: z.boolean(),
    orden: z.number().int().min(0),
    activo: z.boolean(),
  })
  .partial();

export const arancelSchema = z.object({
  tipo: z.enum(ARANCEL_TIPOS),
  nombre: z.string().trim().min(1).max(150),
  importeMatricula: z.number().min(0).default(0),
  importeUnico: z.number().min(0).default(0),
  cantidadCuotas: z.number().int().min(0).max(120).default(0),
  importeCuota: z.number().min(0).default(0),
  diaVencimientoCuota: z.number().int().nullable().default(null),
});

const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  tipoId: z.coerce.number().int().positive().optional(),
  activa: z.enum(['true', 'false']).optional(),
});

@Controller('propuestas')
export class PropuestasController {
  constructor(private readonly propuestas: PropuestasService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get()
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Propuesta[]> {
    return this.propuestas.list({
      search: query.search || undefined,
      tipoId: query.tipoId,
      activa: query.activa === undefined ? undefined : query.activa === 'true',
    });
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Propuesta> {
    return this.propuestas.get(id);
  }

  @Roles('ADMINISTRADOR')
  @Post()
  create(@Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>): Promise<Propuesta> {
    return this.propuestas.create(body);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ): Promise<Propuesta> {
    return this.propuestas.update(id, body);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/componentes')
  componentes(@Param('id', ParseIntPipe) id: number): Promise<Componente[]> {
    return this.propuestas.listComponentes(id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/componentes')
  addComponente(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(componenteSchema)) body: z.infer<typeof componenteSchema>,
  ): Promise<Componente> {
    return this.propuestas.createComponente(id, body);
  }

  @Roles('ADMINISTRADOR')
  @Patch('componentes/:componenteId')
  updateComponente(
    @Param('componenteId', ParseIntPipe) componenteId: number,
    @Body(new ZodValidationPipe(componenteUpdateSchema)) body: z.infer<typeof componenteUpdateSchema>,
  ): Promise<Componente> {
    return this.propuestas.updateComponente(componenteId, body);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/arancel')
  async arancel(@Param('id', ParseIntPipe) id: number): Promise<ArancelRecord> {
    await this.propuestas.get(id);
    const arancel = await this.propuestas.getArancel({ propuestaId: id });
    if (!arancel) throw new NotFoundException('La propuesta no tiene arancel configurado');
    return arancel;
  }

  @Roles('ADMINISTRADOR')
  @Put(':id/arancel')
  async saveArancel(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(arancelSchema)) body: z.infer<typeof arancelSchema>,
  ): Promise<ArancelRecord> {
    await this.propuestas.get(id);
    return this.propuestas.saveArancel({ propuestaId: id }, body);
  }
}
