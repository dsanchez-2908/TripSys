import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { KnexRecoveryRepository } from './knex-recovery.repository.js';
import { RecoveryController } from './recovery.controller.js';
import { RecoveryRepository } from './recovery.repository.js';
import { RecoveryService } from './recovery.service.js';

@Module({
  imports: [UsersModule, NotificationsModule, SettingsModule],
  controllers: [RecoveryController],
  providers: [{ provide: RecoveryRepository, useClass: KnexRecoveryRepository }, RecoveryService],
})
export class RecoveryModule {}
