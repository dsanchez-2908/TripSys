import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Query, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, Roles } from '../auth/decorators.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../auth/session-cookie.js';
import type { SolicitudBeca } from '../becas/becas.repository.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { Env } from '../config/env.schema.js';
import type { Inscripcion, InscripcionComponente } from '../inscripciones/inscripciones.repository.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { type Me, toMe } from '../users/me.js';
import { AutogestionService, type DetalleDisponible, type MiInscripcion, type PropuestaDisponible } from './autogestion.service.js';

const registerSchema = z.object({
  username: z.string().trim().regex(/^[\p{L}\d._@-]{3,100}$/u, 'Usá 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @'),
  password: z.string().min(1),
  nombre: z.string().trim().min(1).max(100),
  apellido: z.string().trim().min(1).max(100),
  dni: z.string().trim().min(6).max(20),
  email: z.email().max(200),
});
const enrollSchema = z.object({ edicionId: z.number().int().positive() });
const consultaSchema = z.object({ pregunta: z.string().trim().min(5, 'Escribí tu consulta').max(2000) });
const becaSchema = z.object({ descripcion: z.string().trim().min(5, 'Contanos por qué pedís la beca').max(2000) });
const becaEdicionSchema = becaSchema.extend({ edicionId: z.number().int().positive() });
const selectSchema = z.object({ ofertaId: z.number().int().positive() });
const limitSchema = z.object({ limite: z.coerce.number().int().min(1).max(50).default(10) });

/** Registro público desde el login del portal de Alumnos. */
@Controller('auth')
export class RegistroController {
  constructor(
    private readonly autogestion: AutogestionService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Public()
  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: z.infer<typeof registerSchema>,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Me> {
    const { token, user } = await this.autogestion.register(body);
    response.status(201).cookie(
      SESSION_COOKIE,
      token,
      sessionCookieOptions(this.config.get('COOKIE_SECURE', { infer: true }), this.config.get('JWT_EXPIRES_MINUTES', { infer: true })),
    );
    return toMe(user);
  }
}

/** Portal del alumno: propuestas disponibles, inscripción y seguimiento de lo propio. */
@Roles('ALUMNO')
@Controller()
export class AutogestionController {
  constructor(private readonly autogestion: AutogestionService) {}

  @Get('autogestion/propuestas')
  disponibles(@CurrentUser() user: CurrentUserData): Promise<PropuestaDisponible[]> {
    return this.autogestion.disponibles(user);
  }

  @Get('autogestion/propuestas/:edicionId')
  detalle(@CurrentUser() user: CurrentUserData, @Param('edicionId', ParseIntPipe) edicionId: number): Promise<DetalleDisponible> {
    return this.autogestion.detalle(user, edicionId);
  }

  @Get('autogestion/propuestas/:edicionId/consultas')
  consultas(@CurrentUser() user: CurrentUserData, @Param('edicionId', ParseIntPipe) edicionId: number): ReturnType<AutogestionService['consultasDe']> {
    return this.autogestion.consultasDe(user, edicionId);
  }

  @Post('autogestion/propuestas/:edicionId/consultas')
  consultar(
    @CurrentUser() user: CurrentUserData,
    @Param('edicionId', ParseIntPipe) edicionId: number,
    @Body(new ZodValidationPipe(consultaSchema)) body: z.infer<typeof consultaSchema>,
  ): ReturnType<AutogestionService['consultar']> {
    return this.autogestion.consultar(user, edicionId, body.pregunta);
  }

  @Post('autogestion/inscripciones')
  inscribirme(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(enrollSchema)) body: z.infer<typeof enrollSchema>,
  ): Promise<Inscripcion> {
    return this.autogestion.inscribirme(user, body.edicionId);
  }

  @Post('autogestion/becas')
  solicitarBeca(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(becaEdicionSchema)) body: z.infer<typeof becaEdicionSchema>,
  ): Promise<SolicitudBeca> {
    return this.autogestion.solicitarBeca(user, body.edicionId, body.descripcion);
  }

  @Post('mis-inscripciones/:id/beca')
  solicitarBecaDeInscripcion(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(becaSchema)) body: z.infer<typeof becaSchema>,
  ): Promise<SolicitudBeca> {
    return this.autogestion.solicitarBecaDeInscripcion(user, id, body.descripcion);
  }

  @Get('mis-becas')
  misBecas(@CurrentUser() user: CurrentUserData): Promise<SolicitudBeca[]> {
    return this.autogestion.misBecas(user);
  }

  @Get('mis-inscripciones')
  mias(@CurrentUser() user: CurrentUserData): Promise<MiInscripcion[]> {
    return this.autogestion.misInscripciones(user);
  }

  @Get('mis-inscripciones/:id')
  mia(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<MiInscripcion> {
    return this.autogestion.miInscripcion(user, id);
  }

  @Post('mis-inscripciones/:id/componentes')
  elegir(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(selectSchema)) body: z.infer<typeof selectSchema>,
  ): Promise<InscripcionComponente[]> {
    return this.autogestion.elegirComponente(user, id, body.ofertaId);
  }

  @Delete('mis-inscripciones/:id/componentes/:seleccionId')
  @HttpCode(200)
  quitar(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Param('seleccionId', ParseIntPipe) seleccionId: number,
  ): Promise<InscripcionComponente[]> {
    return this.autogestion.quitarComponente(user, id, seleccionId);
  }

  @Get('autogestion/proximas-clases')
  proximas(
    @CurrentUser() user: CurrentUserData,
    @Query(new ZodValidationPipe(limitSchema)) query: z.infer<typeof limitSchema>,
  ): ReturnType<AutogestionService['proximasClases']> {
    return this.autogestion.proximasClases(user, query.limite);
  }

  /** "Mis clases": todas las clases por venir de mis cursadas, con el link si son virtuales. */
  @Get('autogestion/mis-clases')
  misClases(@CurrentUser() user: CurrentUserData): ReturnType<AutogestionService['proximasClases']> {
    return this.autogestion.proximasClases(user, 200);
  }
}
