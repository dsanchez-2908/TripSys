import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { ConfiguredEmailTransport, EmailService, EmailTransport } from './email.js';

@Module({
  imports: [SettingsModule],
  providers: [{ provide: EmailTransport, useClass: ConfiguredEmailTransport }, EmailService],
  exports: [EmailService, EmailTransport],
})
export class NotificationsModule {}
