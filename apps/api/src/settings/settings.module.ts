import { Module } from '@nestjs/common';
import { SettingsController } from './settings.controller.js';
import { KnexSettingsRepository } from './knex-settings.repository.js';
import { SettingsRepository } from './settings.repository.js';
import { SettingsService } from './settings.service.js';

@Module({
  controllers: [SettingsController],
  providers: [{ provide: SettingsRepository, useClass: KnexSettingsRepository }, SettingsService],
  exports: [SettingsService],
})
export class SettingsModule {}
