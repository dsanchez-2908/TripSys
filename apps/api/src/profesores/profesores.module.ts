import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { KnexProfesoresRepository } from './knex-profesores.repository.js';
import { ProfesoresController } from './profesores.controller.js';
import { ProfesoresRepository } from './profesores.repository.js';
import { ProfesoresService } from './profesores.service.js';

@Module({
  imports: [UsersModule],
  controllers: [ProfesoresController],
  providers: [{ provide: ProfesoresRepository, useClass: KnexProfesoresRepository }, ProfesoresService],
  exports: [ProfesoresRepository, ProfesoresService],
})
export class ProfesoresModule {}
