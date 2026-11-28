import { Body, Controller, Get, HttpCode, HttpException, HttpStatus, Param, ParseIntPipe, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { CurrentUser, Public, Roles } from '../auth/decorators.js';
import { Clock } from '../common/clock.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { RateLimiter } from './recovery.domain.js';
import type { AccessRequest } from './recovery.repository.js';
import { RecoveryService } from './recovery.service.js';

const requestSchema = z.object({ identifier: z.string().trim().min(1).max(200) });
const tokenQuerySchema = z.object({ token: z.string().trim().min(10).max(200) });
const resetSchema = z.object({ token: z.string().trim().min(10).max(200), newPassword: z.string().min(1) });
const accessRequestSchema = z.object({
  nombre: z.string().trim().min(1).max(150),
  contacto: z.string().trim().min(3).max(200),
  identificador: z.string().trim().max(200).optional(),
  mensaje: z.string().trim().max(500).optional(),
});
const attendSchema = z.object({
  usuarioId: z.number().int().positive().optional(),
  provisionalPassword: z.string().min(1).optional(),
  observacion: z.string().trim().max(300).optional(),
});
const listSchema = z.object({ estado: z.enum(['PENDIENTE', 'ATENDIDA']).optional() });

const GENERIC_REQUEST_REPLY = { message: 'Si los datos coinciden con un usuario con email, te enviamos un enlace para recuperar el acceso.' };

export type AccessRequestView = Omit<AccessRequest, 'atendidaAt' | 'createdAt'> & { atendidaAt: string | null; createdAt: string };

@Controller()
export class RecoveryController {
  /** Frena el abuso de los endpoints públicos: 10 pedidos por IP cada 15 minutos. */
  private readonly limiter = new RateLimiter(10, 15 * 60_000);

  constructor(
    private readonly recovery: RecoveryService,
    private readonly clock: Clock,
  ) {}

  @Public()
  @Post('auth/recovery/request')
  @HttpCode(200)
  async request(@Req() req: Request, @Body(new ZodValidationPipe(requestSchema)) body: z.infer<typeof requestSchema>): Promise<{ message: string }> {
    this.throttle(req, 'request');
    await this.recovery.request(body.identifier);
    return GENERIC_REQUEST_REPLY;
  }

  @Public()
  @Get('auth/recovery/validate')
  validate(@Req() req: Request, @Query(new ZodValidationPipe(tokenQuerySchema)) query: z.infer<typeof tokenQuerySchema>): Promise<{ username: string }> {
    this.throttle(req, 'validate');
    return this.recovery.validate(query.token);
  }

  @Public()
  @Post('auth/recovery/reset')
  @HttpCode(204)
  async reset(@Req() req: Request, @Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>): Promise<void> {
    this.throttle(req, 'reset');
    await this.recovery.reset(body.token, body.newPassword);
  }

  @Public()
  @Post('auth/access-request')
  @HttpCode(201)
  async accessRequest(@Req() req: Request, @Body(new ZodValidationPipe(accessRequestSchema)) body: z.infer<typeof accessRequestSchema>): Promise<{ message: string }> {
    this.throttle(req, 'access-request');
    await this.recovery.requestAccess({
      nombre: body.nombre,
      contacto: body.contacto,
      identificador: body.identificador || null,
      mensaje: body.mensaje || null,
    });
    return { message: 'Recibimos tu pedido. Administración se va a comunicar con vos.' };
  }

  @Roles('ADMINISTRADOR')
  @Get('solicitudes-acceso')
  async list(@Query(new ZodValidationPipe(listSchema)) query: z.infer<typeof listSchema>): Promise<AccessRequestView[]> {
    return (await this.recovery.listAccessRequests(query.estado)).map(toView);
  }

  @Roles('ADMINISTRADOR')
  @Post('solicitudes-acceso/:id/atender')
  @HttpCode(200)
  async attend(
    @CurrentUser() actor: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(attendSchema)) body: z.infer<typeof attendSchema>,
  ): Promise<AccessRequestView> {
    return toView(await this.recovery.attendAccess(id, actor.id, { ...body, observacion: body.observacion || null }));
  }

  private throttle(req: Request, route: string): void {
    if (!this.limiter.allow(`${route}:${req.ip ?? 'unknown'}`, this.clock.now().getTime())) {
      throw new HttpException('Hiciste demasiados intentos. Probá de nuevo en unos minutos.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}

function toView(request: AccessRequest): AccessRequestView {
  return { ...request, atendidaAt: request.atendidaAt?.toISOString() ?? null, createdAt: request.createdAt.toISOString() };
}
