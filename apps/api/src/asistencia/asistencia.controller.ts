import { Body, Controller, Get, Param, ParseIntPipe, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import type { AsistenciaAlumno, ClaseContext, ProfesorEdicion, ProximaClase } from './asistencia.repository.js';
import { AsistenciaService, type AsistenciaPendiente, type ClaseAsistenciaView, type ClaseRoster, type EdicionAsistencia } from './asistencia.service.js';

const registerSchema = z.object({
  registros: z
    .array(
      z.object({
        inscripcionId: z.number().int().positive(),
        estadoAsistenciaId: z.number().int().positive(),
        observacion: z
          .string()
          .trim()
          .max(300)
          .transform((value) => (value === '' ? null : value))
          .nullable()
          .default(null),
      }),
    )
    .min(1),
});

const limitSchema = z.object({ limite: z.coerce.number().int().min(1).max(50).default(10) });

/** Carga de asistencia: el profesor la carga una vez en sus clases; Administración y Supervisión la ven en todas y la corrigen. */
@Controller()
export class AsistenciaController {
  constructor(private readonly asistencia: AsistenciaService) {}

  @Roles('PROFESOR')
  @Get('mis-ediciones')
  misEdiciones(@CurrentUser() user: CurrentUserData): Promise<ProfesorEdicion[]> {
    return this.asistencia.misEdiciones(user);
  }

  @Roles('PROFESOR')
  @Get('mis-ediciones/:id/clases')
  misClases(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<ClaseContext[]> {
    return this.asistencia.misClasesDeEdicion(user, id);
  }

  @Roles('PROFESOR')
  @Get('mis-clases/proximas')
  proximas(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(limitSchema)) query: z.infer<typeof limitSchema>,
  ): Promise<ProximaClase[]> {
    return this.asistencia.proximasClases(user, query.limite);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'PROFESOR')
  @Get('clases/:id/asistencia')
  roster(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<ClaseRoster> {
    return this.asistencia.roster(user, id);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'PROFESOR')
  @Put('clases/:id/asistencia')
  register(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(registerSchema)) body: z.infer<typeof registerSchema>,
  ): Promise<ClaseRoster> {
    return this.asistencia.register(user, id, body.registros);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('ediciones/:id/clases-asistencia')
  clasesDeEdicion(@Param('id', ParseIntPipe) id: number): Promise<ClaseAsistenciaView[]> {
    return this.asistencia.clasesDeEdicion(id);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('asistencia/pendientes')
  pendientes(): Promise<AsistenciaPendiente> {
    return this.asistencia.pendientes();
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'PROFESOR')
  @Get('ediciones/:id/asistencia')
  resumenEdicion(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<EdicionAsistencia> {
    return this.asistencia.resumenEdicion(user, id);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('asistencia/resumen')
  resumenGeneral(): ReturnType<AsistenciaService['resumenGeneral']> {
    return this.asistencia.resumenGeneral();
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('alumnos/:id/asistencias')
  deAlumno(@Param('id', ParseIntPipe) id: number): ReturnType<AsistenciaService['deAlumno']> {
    return this.asistencia.deAlumno(id);
  }
}

@Roles('ALUMNO')
@Controller('mi-legajo')
export class MisAsistenciasController {
  constructor(private readonly asistencia: AsistenciaService) {}

  @Get('asistencias')
  mine(@CurrentUser() user: CurrentUserData): Promise<{ registros: AsistenciaAlumno[]; faltasTotales: number; porEdicion: { edicionId: number; edicion: string; faltas: number }[] }> {
    return this.asistencia.deAlumno(user.alumnoId ?? -1);
  }
}
