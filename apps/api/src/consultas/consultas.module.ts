import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PropuestasModule } from '../propuestas/propuestas.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { ConsultasController } from './consultas.controller.js';
import { ConsultasRepository } from './consultas.repository.js';
import { ConsultasService } from './consultas.service.js';
import { KnexConsultasRepository } from './knex-consultas.repository.js';

@Module({
  imports: [AlumnosModule, EdicionesModule, NotificationsModule, PropuestasModule, SettingsModule, UsersModule],
  controllers: [ConsultasController],
  providers: [{ provide: ConsultasRepository, useClass: KnexConsultasRepository }, ConsultasService],
  exports: [ConsultasService],
})
export class ConsultasModule {}
