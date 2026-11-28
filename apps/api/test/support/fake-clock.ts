import { Clock } from '../../src/common/clock.js';

/** Reloj controlable para probar plazos (tolerancia de cuotas, vencimiento de reservas). */
export class FakeClock extends Clock {
  constructor(private current: Date = new Date('2026-03-10T15:00:00Z')) {
    super();
  }

  now(): Date {
    return new Date(this.current);
  }

  set(date: Date | string): void {
    this.current = new Date(date);
  }

  advanceDays(days: number): void {
    this.current = new Date(this.current.getTime() + days * 86_400_000);
  }

  advanceMinutes(minutes: number): void {
    this.current = new Date(this.current.getTime() + minutes * 60_000);
  }
}
