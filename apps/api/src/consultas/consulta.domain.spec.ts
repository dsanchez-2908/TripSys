import { describe, expect, it } from 'vitest';
import { effectiveConsultaModo, isVisibleToStudent, publicAuthorName } from './consulta.domain.js';

describe('consultas: visibilidad', () => {
  it('la edición prevalece sobre la propuesta y, si no define nada, hereda', () => {
    expect(effectiveConsultaModo(null, 'PUBLICAS')).toBe('PUBLICAS');
    expect(effectiveConsultaModo('PRIVADAS', 'PUBLICAS')).toBe('PRIVADAS');
    expect(effectiveConsultaModo('DESHABILITADAS', 'PUBLICAS')).toBe('DESHABILITADAS');
  });

  it('el alumno ve siempre las suyas; las ajenas solo si son públicas y están respondidas', () => {
    const own = { estado: 'PENDIENTE', alumnoId: 1 } as const;
    const answered = { estado: 'RESPONDIDA', alumnoId: 2 } as const;
    const pending = { estado: 'PENDIENTE', alumnoId: 2 } as const;
    const discarded = { estado: 'DESCARTADA', alumnoId: 2 } as const;
    expect(isVisibleToStudent(own, 1, 'PRIVADAS')).toBe(true);
    expect(isVisibleToStudent(answered, 1, 'PUBLICAS')).toBe(true);
    expect(isVisibleToStudent(answered, 1, 'PRIVADAS')).toBe(false);
    expect(isVisibleToStudent(pending, 1, 'PUBLICAS')).toBe(false);
    expect(isVisibleToStudent(discarded, 1, 'PUBLICAS')).toBe(false);
  });

  it('a los demás alumnos se les muestra solo la inicial del apellido', () => {
    expect(publicAuthorName('Ana', 'Pérez')).toBe('Ana P.');
    expect(publicAuthorName(' Luz ', '')).toBe('Luz');
  });
});
