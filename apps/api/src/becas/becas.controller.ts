import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { BECA_APLICA_A } from '../propuestas/arancel.domain.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import type { SolicitudBeca } from './becas.repository.js';
import { BecasService } from './becas.service.js';

const listSchema = z.object({
  estado: z.enum(['PENDIENTE', 'APROBADA', 'RECHAZADA', 'CANCELADA']).optional(),
  alumnoId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().optional(),
});

const approveSchema = z.object({
  becaId: z.number().int().positive().optional(),
  porcentaje: z.number().gt(0).max(100).optional(),
  monto: z.number().gt(0).optional(),
  aplicaA: z.enum(BECA_APLICA_A).optional(),
  observacion: z.string().trim().max(500).optional(),
});
const rejectSchema = z.object({ motivo: z.string().trim().min(1).max(500) });

/** Evaluación de solicitudes de beca: la resuelven Administración y Supervisión. */
@Roles('ADMINISTRADOR', 'SUPERVISOR')
@Controller('becas/solicitudes')
export class BecasController {
  constructor(private readonly becas: BecasService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listSchema)) query: z.infer<typeof listSchema>): Promise<SolicitudBeca[]> {
    return this.becas.list({ ...query, search: query.search || undefined });
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<SolicitudBeca> {
    return this.becas.get(id);
  }

  @Post(':id/aprobar')
  @HttpCode(200)
  approve(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(approveSchema)) body: z.infer<typeof approveSchema>,
  ): Promise<SolicitudBeca> {
    return this.becas.approve(user, id, { ...body, observacion: body.observacion || null });
  }

  @Post(':id/rechazar')
  @HttpCode(200)
  reject(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(rejectSchema)) body: z.infer<typeof rejectSchema>,
  ): Promise<SolicitudBeca> {
    return this.becas.reject(user, id, body.motivo);
  }
}
