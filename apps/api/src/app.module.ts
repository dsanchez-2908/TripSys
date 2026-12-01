import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { AuthModule } from './auth/auth.module.js';
import { RecoveryModule } from './recovery/recovery.module.js';
import { BecasModule } from './becas/becas.module.js';
import { ConsultasModule } from './consultas/consultas.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { ClockModule } from './common/clock.js';
import { validateEnv } from './config/env.schema.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthController } from './health/health.controller.js';
import { HistoryModule } from './history/history.js';
import { SettingsModule } from './settings/settings.module.js';
import { UsersModule } from './users/users.module.js';
import { ProfesoresModule } from './profesores/profesores.module.js';
import { AlumnosModule } from './alumnos/alumnos.module.js';
import { FilesModule } from './files/files.module.js';
import { CatalogosModule } from './catalogos/catalogos.module.js';
import { PropuestasModule } from './propuestas/propuestas.module.js';
import { EdicionesModule } from './ediciones/ediciones.module.js';
import { InscripcionesModule } from './inscripciones/inscripciones.module.js';
import { AsistenciaModule } from './asistencia/asistencia.module.js';
import { PagosModule } from './pagos/pagos.module.js';
import { AutogestionModule } from './autogestion/autogestion.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ClockModule,
    DatabaseModule,
    HistoryModule,
    SettingsModule,
    FilesModule,
    UsersModule,
    AuthModule,
    RecoveryModule,
    BecasModule,
    ConsultasModule,
    ProfesoresModule,
    AlumnosModule,
    CatalogosModule,
    PropuestasModule,
    EdicionesModule,
    InscripcionesModule,
    AsistenciaModule,
    PagosModule,
    AutogestionModule,
    DashboardModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
