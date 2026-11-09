import { Module } from '@nestjs/common';
import { FilesModule } from '../files/files.module.js';
import { UsersModule } from '../users/users.module.js';
import { AlumnosController, MiLegajoController } from './alumnos.controller.js';
import { AlumnosRepository } from './alumnos.repository.js';
import { AlumnosService } from './alumnos.service.js';
import { KnexAlumnosRepository } from './knex-alumnos.repository.js';

@Module({
  imports: [UsersModule, FilesModule],
  controllers: [AlumnosController, MiLegajoController],
  providers: [{ provide: AlumnosRepository, useClass: KnexAlumnosRepository }, AlumnosService],
  exports: [AlumnosRepository, AlumnosService],
})
export class AlumnosModule {}
