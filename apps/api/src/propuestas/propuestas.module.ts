import { Module } from '@nestjs/common';
import { KnexPropuestasRepository } from './knex-propuestas.repository.js';
import { PropuestasController } from './propuestas.controller.js';
import { PropuestasRepository } from './propuestas.repository.js';
import { PropuestasService } from './propuestas.service.js';

@Module({
  controllers: [PropuestasController],
  providers: [{ provide: PropuestasRepository, useClass: KnexPropuestasRepository }, PropuestasService],
  exports: [PropuestasService],
})
export class PropuestasModule {}
