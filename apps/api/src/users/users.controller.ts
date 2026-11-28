import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from './current-user.js';
import { INTERNAL_ROLES, ROLES } from './roles.js';
import type { UserRecord } from './users.repository.js';
import { UsersService } from './users.service.js';

const usernameSchema = z
  .string()
  .trim()
  .regex(/^[\p{L}\d._@-]{3,100}$/u, 'Usá 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @');

const createSchema = z.object({
  username: usernameSchema,
  nombre: z.string().trim().min(1).max(100),
  apellido: z.string().trim().min(1).max(100),
  email: z.email('Ingresá un email válido: ahí se envía la clave provisoria').max(200),
  role: z.enum(INTERNAL_ROLES),
  provisionalPassword: z.string().min(1),
});

const updateSchema = z.object({
  nombre: z.string().trim().min(1).max(100).optional(),
  apellido: z.string().trim().min(1).max(100).optional(),
  email: z.email().max(200).nullable().optional(),
  active: z.boolean().optional(),
});

const resetSchema = z.object({ provisionalPassword: z.string().min(1) });

const listQuerySchema = z.object({
  role: z.enum(ROLES).optional(),
  search: z.string().trim().optional(),
});

export type UserView = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  /** Si sigue con clave provisoria: hasta cuándo tiene para elegir la definitiva. */
  provisionalExpiresAt: string | null;
  /** `PLAZO_CLAVE_VENCIDO` cuando el sistema lo bloqueó por no cambiar la clave a tiempo. */
  blockReason: string | null;
  alumnoId: number | null;
  profesorId: number | null;
  lastLoginAt: string | null;
  createdAt: string;
};

/** Administración de todos los usuarios: internos (alta y edición) y alumnos/profesores (estado y clave). */
@Roles('ADMINISTRADOR')
@Controller('usuarios')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<UserView[]> {
    return (await this.users.list({ roles: query.role ? [query.role] : undefined, search: query.search || undefined })).map(toView);
  }

  @Post()
  async create(@Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>): Promise<UserView> {
    return toView(await this.users.createInternal(body));
  }

  @Patch(':id')
  async update(
    @CurrentUser() actor: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ): Promise<UserView> {
    return toView(await this.users.updateUser(actor, id, body));
  }

  @Post(':id/reset-password')
  @HttpCode(204)
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>,
  ): Promise<void> {
    await this.users.resetAnyPassword(id, body.provisionalPassword);
  }
}

function toView(user: UserRecord): UserView {
  return {
    id: user.id,
    username: user.username,
    nombre: user.nombre,
    apellido: user.apellido,
    email: user.email,
    role: user.role,
    active: user.active,
    mustChangePassword: user.mustChangePassword,
    provisionalExpiresAt: user.mustChangePassword ? (user.provisionalDeadline?.toISOString() ?? null) : null,
    blockReason: user.blockReason,
    alumnoId: user.alumnoId,
    profesorId: user.profesorId,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
