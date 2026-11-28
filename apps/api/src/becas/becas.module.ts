import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { CatalogosModule } from '../catalogos/catalogos.module.js';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { InscripcionesModule } from '../inscripciones/inscripciones.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PropuestasModule } from '../propuestas/propuestas.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { BecasController } from './becas.controller.js';
import { BecasRepository } from './becas.repository.js';
import { BecasService } from './becas.service.js';
import { KnexBecasRepository } from './knex-becas.repository.js';

@Module({
  imports: [AlumnosModule, CatalogosModule, EdicionesModule, InscripcionesModule, NotificationsModule, PropuestasModule, SettingsModule, UsersModule],
  controllers: [BecasController],
  providers: [{ provide: BecasRepository, useClass: KnexBecasRepository }, BecasService],
  exports: [BecasService],
})
export class BecasModule {}
