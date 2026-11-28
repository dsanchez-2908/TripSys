import { Module } from '@nestjs/common';
import { CredentialsModule } from '../auth/credentials.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { KnexUsersRepository } from './knex-users.repository.js';
import { ProvisionalPasswordSweeper } from './provisional-password.sweeper.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [CredentialsModule, NotificationsModule, SettingsModule],
  controllers: [UsersController],
  providers: [{ provide: UsersRepository, useClass: KnexUsersRepository }, UsersService, ProvisionalPasswordSweeper],
  exports: [UsersRepository, UsersService],
})
export class UsersModule {}
