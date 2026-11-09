import { describe, expect, it } from 'vitest';
import { canTakeAttendance, summarizeAttendance } from './asistencia.domain.js';

describe('summarizeAttendance', () => {
  it('cuenta las faltas según el catálogo y calcula el porcentaje sobre las clases dictadas', () => {
    const summary = summarizeAttendance([{ cuentaFalta: false }, { cuentaFalta: true }, { cuentaFalta: false }, { cuentaFalta: true }], 5);
    expect(summary).toEqual({ clasesDictadas: 5, registradas: 4, faltas: 2, porcentajeAsistencia: 60 });
  });

  it('sin clases dictadas no hay porcentaje', () => {
    expect(summarizeAttendance([], 0).porcentajeAsistencia).toBeNull();
  });
});

describe('canTakeAttendance', () => {
  it('permite tomar asistencia el día de la clase o después, no antes', () => {
    expect(canTakeAttendance('2026-04-07', '2026-04-07')).toBe(true);
    expect(canTakeAttendance('2026-04-07', '2026-04-08')).toBe(true);
    expect(canTakeAttendance('2026-04-07', '2026-04-06')).toBe(false);
  });
});
