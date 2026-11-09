import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';
import { SettingsModule } from '../settings/settings.module.js';
import { PasswordHasher } from './password-hasher.js';
import { PasswordPolicyService } from './password-policy.service.js';

/** Hash y política de clave: lo comparten Auth y Users sin depender entre sí. */
@Module({
  imports: [SettingsModule],
  providers: [
    {
      provide: PasswordHasher,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new PasswordHasher(config.get('PASSWORD_HASH_ITERATIONS', { infer: true })),
    },
    PasswordPolicyService,
  ],
  exports: [PasswordHasher, PasswordPolicyService],
})
export class CredentialsModule {}
