import { Module } from '@nestjs/common';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { AsistenciaController, MisAsistenciasController } from './asistencia.controller.js';
import { AsistenciaRepository } from './asistencia.repository.js';
import { AsistenciaService } from './asistencia.service.js';
import { KnexAsistenciaRepository } from './knex-asistencia.repository.js';

@Module({
  imports: [EdicionesModule],
  controllers: [AsistenciaController, MisAsistenciasController],
  providers: [{ provide: AsistenciaRepository, useClass: KnexAsistenciaRepository }, AsistenciaService],
  exports: [AsistenciaService],
})
export class AsistenciaModule {}
