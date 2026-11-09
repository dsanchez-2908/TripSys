import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { CatalogosModule } from '../catalogos/catalogos.module.js';
import { FilesModule } from '../files/files.module.js';
import { InscripcionesModule } from '../inscripciones/inscripciones.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { UsersModule } from '../users/users.module.js';
import { KnexPagosRepository } from './knex-pagos.repository.js';
import { MisPagosController, PagosController } from './pagos.controller.js';
import { PagosRepository } from './pagos.repository.js';
import { PagosService } from './pagos.service.js';

@Module({
  imports: [AlumnosModule, CatalogosModule, FilesModule, InscripcionesModule, NotificationsModule, SettingsModule, UsersModule],
  controllers: [PagosController, MisPagosController],
  providers: [{ provide: PagosRepository, useClass: KnexPagosRepository }, PagosService],
  exports: [PagosRepository, PagosService],
})
export class PagosModule {}
