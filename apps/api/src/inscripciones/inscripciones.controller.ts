import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { INSCRIPCION_ESTADOS } from './inscripcion.domain.js';
import type { Inscripcion, InscripcionComponente } from './inscripciones.repository.js';
import { type CuotaView, InscripcionesService, type Trayectoria } from './inscripciones.service.js';

const createSchema = z.object({
  alumnoId: z.number().int().positive(),
  edicionId: z.number().int().positive(),
  becaId: z.number().int().positive().nullable().default(null),
});
const cancelSchema = z.object({ motivo: z.string().trim().min(1).max(300) });
const closeSchema = z.object({
  estado: z.enum(['FINALIZADA', 'INCOMPLETA']),
  motivo: z.string().trim().max(300).nullable().default(null),
});
const selectSchema = z.object({ ofertaId: z.number().int().positive() });
const resultSchema = z.object({ estado: z.enum(['APROBADA', 'INCOMPLETA']) });
const listQuerySchema = z.object({
  alumnoId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  estado: z.enum(INSCRIPCION_ESTADOS).optional(),
  search: z.string().trim().optional(),
});

const waitlistQuerySchema = z.object({
  propuestaId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
});

@Controller('inscripciones')
export class InscripcionesController {
  constructor(private readonly inscripciones: InscripcionesService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get()
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Inscripcion[]> {
    return this.inscripciones.list({
      alumnoId: query.alumnoId,
      edicionId: query.edicionId,
      propuestaId: query.propuestaId,
      estados: query.estado ? [query.estado] : undefined,
      search: query.search || undefined,
    });
  }

  @Roles('ADMINISTRADOR')
  @Post('barrido')
  @HttpCode(200)
  sweep(): ReturnType<InscripcionesService['sweep']> {
    return this.inscripciones.sweep();
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('lista-espera/resumen')
  listaEsperaResumen(): ReturnType<InscripcionesService['listaEsperaResumen']> {
    return this.inscripciones.listaEsperaResumen();
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('lista-espera/contactos')
  listaEsperaContactos(
    @Query(new ZodValidationPipe(waitlistQuerySchema)) query: z.infer<typeof waitlistQuerySchema>,
  ): ReturnType<InscripcionesService['listaEsperaContactos']> {
    return this.inscripciones.listaEsperaContactos(query);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Inscripcion> {
    return this.inscripciones.get(id);
  }

  /** Inscripción manual desde Administración (alta asistida); admite beca. */
  @Roles('ADMINISTRADOR')
  @Post()
  create(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>,
  ): Promise<Inscripcion> {
    return this.inscripciones.enroll(body, user.id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/cancelar')
  @HttpCode(200)
  cancel(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(cancelSchema)) body: z.infer<typeof cancelSchema>,
  ): Promise<Inscripcion> {
    return this.inscripciones.cancel(id, body.motivo, user.id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/cerrar')
  @HttpCode(200)
  close(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(closeSchema)) body: z.infer<typeof closeSchema>,
  ): Promise<Inscripcion> {
    return this.inscripciones.close(id, body.estado, body.motivo, user.id);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get(':id/cuotas')
  cuotas(@Param('id', ParseIntPipe) id: number): Promise<CuotaView[]> {
    return this.inscripciones.cuotas(id);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/componentes')
  componentes(@Param('id', ParseIntPipe) id: number): Promise<InscripcionComponente[]> {
    return this.inscripciones.listComponentes(id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/componentes')
  selectComponent(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(selectSchema)) body: z.infer<typeof selectSchema>,
  ): Promise<InscripcionComponente[]> {
    return this.inscripciones.selectComponent(id, body.ofertaId, user.id);
  }

  @Roles('ADMINISTRADOR')
  @Delete(':id/componentes/:seleccionId')
  unselectComponent(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Param('seleccionId', ParseIntPipe) seleccionId: number,
  ): Promise<InscripcionComponente[]> {
    return this.inscripciones.unselectComponent(id, seleccionId, user.id);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id/componentes/:seleccionId')
  setComponentResult(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Param('seleccionId', ParseIntPipe) seleccionId: number,
    @Body(new ZodValidationPipe(resultSchema)) body: z.infer<typeof resultSchema>,
  ): Promise<InscripcionComponente[]> {
    return this.inscripciones.setComponentResult(id, seleccionId, body.estado, user.id);
  }
}

/** Datos académicos del legajo: una única trayectoria por alumno, sin importar la propuesta. */
@Controller('alumnos')
export class TrayectoriaController {
  constructor(private readonly inscripciones: InscripcionesService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/trayectoria')
  trayectoria(@Param('id', ParseIntPipe) id: number): Promise<Trayectoria> {
    return this.inscripciones.trayectoria(id);
  }
}
