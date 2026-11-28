import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { CatalogosModule } from '../catalogos/catalogos.module.js';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { PropuestasModule } from '../propuestas/propuestas.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { InscripcionesController, TrayectoriaController } from './inscripciones.controller.js';
import { InscripcionesRepository } from './inscripciones.repository.js';
import { InscripcionesService } from './inscripciones.service.js';
import { KnexInscripcionesRepository } from './knex-inscripciones.repository.js';

@Module({
  imports: [AlumnosModule, CatalogosModule, EdicionesModule, NotificationsModule, PropuestasModule, SettingsModule],
  controllers: [InscripcionesController, TrayectoriaController],
  providers: [{ provide: InscripcionesRepository, useClass: KnexInscripcionesRepository }, InscripcionesService],
  exports: [InscripcionesRepository, InscripcionesService],
})
export class InscripcionesModule {}
