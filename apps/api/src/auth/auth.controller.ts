import { Body, Controller, Get, HttpCode, Post, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { Env } from '../config/env.schema.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { toMe, type Me } from '../users/me.js';
import { AllowPasswordChange, AnyUser, CurrentUser, Public } from './decorators.js';
import { AuthService } from './auth.service.js';
import { SESSION_COOKIE, sessionCookieOptions } from './session-cookie.js';

const loginSchema = z.object({ username: z.string().trim().min(1), password: z.string().min(1) });
const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(1) });

@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  @Public()
  @Post('auth/login')
  @HttpCode(200)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Res({ passthrough: true }) response: Response,
  ): Promise<Me> {
    const { token, user } = await this.auth.login(body.username, body.password);
    response.cookie(
      SESSION_COOKIE,
      token,
      sessionCookieOptions(
        this.config.get('COOKIE_SECURE', { infer: true }),
        this.config.get('JWT_EXPIRES_MINUTES', { infer: true }),
      ),
    );
    return toMe(user);
  }

  @AnyUser()
  @Post('auth/logout')
  @HttpCode(204)
  @AllowPasswordChange()
  logout(@Res({ passthrough: true }) response: Response): void {
    response.clearCookie(SESSION_COOKIE, { path: '/' });
  }

  @AnyUser()
  @AllowPasswordChange()
  @Post('auth/change-password')
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: z.infer<typeof changePasswordSchema>,
  ): Promise<void> {
    await this.auth.changePassword(user, body.currentPassword, body.newPassword);
  }

  /** Abierto a todo usuario autenticado: el SPA decide a dónde llevarlo según su rol. */
  @AnyUser()
  @AllowPasswordChange()
  @Get('me')
  me(@CurrentUser() user: CurrentUserData): Me {
    return toMe(user);
  }
}
