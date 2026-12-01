import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { BecasModule } from '../becas/becas.module.js';
import { ConsultasModule } from '../consultas/consultas.module.js';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { InscripcionesModule } from '../inscripciones/inscripciones.module.js';
import { PropuestasModule } from '../propuestas/propuestas.module.js';
import { AutogestionController, RegistroController } from './autogestion.controller.js';
import { AutogestionService } from './autogestion.service.js';

@Module({
  imports: [AlumnosModule, AuthModule, BecasModule, ConsultasModule, EdicionesModule, InscripcionesModule, PropuestasModule],
  controllers: [AutogestionController, RegistroController],
  providers: [AutogestionService],
  exports: [AutogestionService],
})
export class AutogestionModule {}
