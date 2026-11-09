import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from './current-user.js';
import { INTERNAL_ROLES } from './roles.js';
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
  email: z.email().max(200).nullable().default(null),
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

export type UserView = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: string;
  active: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

@Roles('ADMINISTRADOR')
@Controller('usuarios')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(): Promise<UserView[]> {
    return (await this.users.list()).map(toView);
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
    return toView(await this.users.updateInternal(actor, id, body));
  }

  @Post(':id/reset-password')
  @HttpCode(204)
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>,
  ): Promise<void> {
    await this.users.resetPassword(id, body.provisionalPassword);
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
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}
