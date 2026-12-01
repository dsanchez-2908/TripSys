import { Module } from '@nestjs/common';
import { AlumnosModule } from '../alumnos/alumnos.module.js';
import { AsistenciaModule } from '../asistencia/asistencia.module.js';
import { AutogestionModule } from '../autogestion/autogestion.module.js';
import { BecasModule } from '../becas/becas.module.js';
import { ConsultasModule } from '../consultas/consultas.module.js';
import { EdicionesModule } from '../ediciones/ediciones.module.js';
import { InscripcionesModule } from '../inscripciones/inscripciones.module.js';
import { PagosModule } from '../pagos/pagos.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [AlumnosModule, AsistenciaModule, AutogestionModule, BecasModule, ConsultasModule, EdicionesModule, InscripcionesModule, PagosModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
