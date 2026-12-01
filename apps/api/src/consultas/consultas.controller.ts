import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { CONSULTA_ESTADOS } from './consulta.domain.js';
import type { Consulta } from './consultas.repository.js';
import { ConsultasService } from './consultas.service.js';

const listSchema = z.object({
  estado: z.enum(CONSULTA_ESTADOS).optional(),
  alumnoId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
});
const answerSchema = z.object({ respuesta: z.string().trim().min(1, 'Escribí la respuesta').max(4000) });

/** Bandeja de consultas de los alumnos: la atienden Administración y Supervisión. */
@Roles('ADMINISTRADOR', 'SUPERVISOR')
@Controller('consultas')
export class ConsultasController {
  constructor(private readonly consultas: ConsultasService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listSchema)) query: z.infer<typeof listSchema>): Promise<Consulta[]> {
    return this.consultas.list({ ...query, search: query.search || undefined });
  }

  @Get('pendientes/total')
  async pendientes(): Promise<{ total: number }> {
    return { total: await this.consultas.countPending() };
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Consulta> {
    return this.consultas.get(id);
  }

  @Post(':id/responder')
  @HttpCode(200)
  answer(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(answerSchema)) body: z.infer<typeof answerSchema>,
  ): Promise<Consulta> {
    return this.consultas.answer(user, id, body.respuesta);
  }

  @Post(':id/descartar')
  @HttpCode(200)
  discard(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<Consulta> {
    return this.consultas.discard(user, id);
  }
}
