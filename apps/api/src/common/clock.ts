import { Global, Injectable, Module } from '@nestjs/common';

/** Hora actual detrás de un puerto: los plazos (tolerancia, reservas) se prueban moviendo un reloj falso. */
export abstract class Clock {
  abstract now(): Date;
}

@Injectable()
export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}

@Global()
@Module({
  providers: [{ provide: Clock, useClass: SystemClock }],
  exports: [Clock],
})
export class ClockModule {}

const ARGENTINA_TIME_ZONE = 'America/Argentina/Buenos_Aires';

/** Fecha "de hoy" (yyyy-MM-dd) en Argentina, no en UTC. */
export function todayInArgentina(clock: Clock): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ARGENTINA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(clock.now());
}
