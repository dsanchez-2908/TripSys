import { Module } from '@nestjs/common';
import { ProfesoresModule } from '../profesores/profesores.module.js';
import { PropuestasModule } from '../propuestas/propuestas.module.js';
import { EdicionesController, ClasesController } from './ediciones.controller.js';
import { EdicionHooks } from './edicion-hooks.js';
import { EdicionesRepository } from './ediciones.repository.js';
import { EdicionesService } from './ediciones.service.js';
import { KnexEdicionesRepository } from './knex-ediciones.repository.js';

@Module({
  imports: [PropuestasModule, ProfesoresModule],
  controllers: [EdicionesController, ClasesController],
  providers: [{ provide: EdicionesRepository, useClass: KnexEdicionesRepository }, EdicionesService, EdicionHooks],
  exports: [EdicionesRepository, EdicionesService, EdicionHooks],
})
export class EdicionesModule {}
