import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_UNICO, createAlumno, createEdicionAbierta, createPropuesta } from './support/fixtures.js';
import { type TestApp, createTestApp } from './support/test-app.js';

describe('dashboards por rol (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
    const admin = await t.sessionFor('admin');
    const edicion = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: ARANCEL_UNICO, cupo: 1 });
    for (let index = 0; index < 2; index += 1) {
      const alumno = await createAlumno(admin);
      await admin.post('/api/inscripciones').send({ alumnoId: alumno.id, edicionId: edicion.id }).expect(201);
    }
  });
  afterAll(() => t.close());

  it('cada rol recibe su propio dashboard con la información importante para su portal', async () => {
    const admin = (await (await t.sessionFor('admin')).get('/api/dashboard').expect(200)).body;
    expect(admin.role).toBe('ADMINISTRADOR');
    expect(admin).toEqual(expect.objectContaining({ alumnosActivos: expect.any(Number), pagosPendientesValidar: expect.any(Object), edicionesConCupo: expect.any(Array), inscripcionesRecientes: expect.any(Array) }));
    expect(admin.inscripcionesRecientes.length).toBeGreaterThan(0);
    expect(admin).toEqual(
      expect.objectContaining({
        asistenciaPendiente: expect.objectContaining({ totalClases: expect.any(Number), profesores: expect.any(Array) }),
        becasPendientes: expect.objectContaining({ total: expect.any(Number) }),
        listaEspera: expect.objectContaining({ totalAlumnos: expect.any(Number), propuestas: expect.any(Array) }),
      }),
    );
    expect(admin.listaEspera.totalAlumnos).toBeGreaterThanOrEqual(1);

    const supervisor = (await (await t.sessionFor('supervisor')).get('/api/dashboard').expect(200)).body;
    expect(supervisor.role).toBe('SUPERVISOR');
    expect(supervisor.listasEspera.some((item: { enEspera: number }) => item.enEspera === 1)).toBe(true);
    expect(supervisor.ocupacion[0]).toHaveProperty('porcentaje');
    expect(supervisor.asistenciaPendiente).toBeDefined();
    expect(supervisor.becasPendientes).toBeDefined();

    const contaduria = (await (await t.sessionFor('contaduria')).get('/api/dashboard').expect(200)).body;
    expect(contaduria).toEqual(expect.objectContaining({ role: 'CONTADURIA', facturasPendientes: expect.any(Object), cuotasVencidas: expect.any(Object) }));

    const profesor = (await (await t.sessionFor('profesor')).get('/api/dashboard').expect(200)).body;
    expect(profesor).toEqual(expect.objectContaining({ role: 'PROFESOR', misEdiciones: expect.any(Array), proximasClases: expect.any(Array), clasesDeHoy: expect.any(Array) }));

    const alumno = (await (await t.sessionFor('alumno')).get('/api/dashboard').expect(200)).body;
    expect(alumno).toEqual(expect.objectContaining({ role: 'ALUMNO', misPropuestas: expect.any(Array), pagosPendientes: expect.any(Array), faltas: expect.any(Number) }));
  });

  it('sin sesión no hay dashboard', async () => {
    await t.anonymous().get('/api/dashboard').expect(401);
  });
});
