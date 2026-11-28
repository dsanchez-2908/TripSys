import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { Profesor, ProfesorFilter } from './profesores.repository.js';
import { ProfesoresService } from './profesores.service.js';

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable();
const optionalText = (max: number) => nullableText(max).default(null);

const createSchema = z.object({
  username: z.string().trim().regex(/^[\p{L}\d._@-]{3,100}$/u, 'Usá 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @'),
  provisionalPassword: z.string().min(1),
  nombre: z.string().trim().min(1).max(100),
  apellido: z.string().trim().min(1).max(100),
  dni: optionalText(20),
  email: z.email().max(200),
  telefono: optionalText(40),
  especialidad: optionalText(150),
});

const updateSchema = z.object({
  nombre: z.string().trim().min(1).max(100).optional(),
  apellido: z.string().trim().min(1).max(100).optional(),
  dni: nullableText(20).optional(),
  email: z.email().max(200).optional(),
  telefono: nullableText(40).optional(),
  especialidad: nullableText(150).optional(),
  activo: z.boolean().optional(),
});

const resetSchema = z.object({ provisionalPassword: z.string().min(1) });

const optionalFilterText = z.string().trim().max(100).optional();
const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  activo: z.enum(['true', 'false']).optional(),
  nombre: optionalFilterText,
  apellido: optionalFilterText,
  dni: optionalFilterText,
  email: optionalFilterText,
  telefono: optionalFilterText,
  usuario: optionalFilterText,
  especialidad: optionalFilterText,
  altaDesde: z.iso.date().optional(),
  altaHasta: z.iso.date().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
});

@Controller('profesores')
export class ProfesoresController {
  constructor(private readonly profesores: ProfesoresService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get()
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Profesor[]> {
    const { activo, ...rest } = query;
    return this.profesores.list({
      ...(Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== '' && value !== undefined)) as ProfesorFilter),
      activo: activo === undefined ? undefined : activo === 'true',
    });
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Profesor> {
    return this.profesores.get(id);
  }

  @Roles('ADMINISTRADOR')
  @Post()
  create(@Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>): Promise<Profesor> {
    return this.profesores.create(body);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ): Promise<Profesor> {
    return this.profesores.update(id, body);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/reset-password')
  @HttpCode(204)
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>,
  ): Promise<void> {
    await this.profesores.resetPassword(id, body.provisionalPassword);
  }
}
