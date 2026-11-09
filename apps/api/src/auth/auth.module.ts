import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import type { Env } from '../config/env.schema.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { CredentialsModule } from './credentials.module.js';
import { CurrentUserGuard } from './current-user.guard.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';
import { JoseTokenService, TokenService } from './token-service.js';

@Module({
  imports: [UsersModule, CredentialsModule, SettingsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    {
      provide: TokenService,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new JoseTokenService(
          config.get('JWT_SECRET', { infer: true }),
          config.get('JWT_EXPIRES_MINUTES', { infer: true }),
        ),
    },
    // El orden importa: autenticar, resolver el usuario vigente y recién ahí autorizar por rol.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: CurrentUserGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
