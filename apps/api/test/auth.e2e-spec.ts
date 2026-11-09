import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FINAL_PASSWORD, type TestApp, createTestApp } from './support/test-app.js';
import { TEST_PROVISIONAL_PASSWORD } from './support/test-env.js';

describe('autenticación y usuarios (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('rechaza el acceso sin sesión', async () => {
    await t.anonymous().get('/api/me').expect(401);
    await t.anonymous().get('/api/usuarios').expect(401);
  });

  it('el login falla con clave incorrecta sin revelar si el usuario existe', async () => {
    const wrongPassword = await t.anonymous().post('/api/auth/login').send({ username: 'admin', password: 'Incorrecta-1!' });
    const unknownUser = await t.anonymous().post('/api/auth/login').send({ username: 'nadie', password: 'Incorrecta-1!' });
    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownUser.body.message);
  });

  it('el primer ingreso con clave provisoria obliga a cambiarla antes de operar', async () => {
    await (await t.sessionFor('admin'))
      .post('/api/usuarios')
      .send({ username: 'primer.ingreso', nombre: 'Pía', apellido: 'Ingreso', email: null, role: 'SUPERVISOR', provisionalPassword: TEST_PROVISIONAL_PASSWORD })
      .expect(201);

    const agent = t.anonymous();
    const login = await agent.post('/api/auth/login').send({ username: 'primer.ingreso', password: TEST_PROVISIONAL_PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.mustChangePassword).toBe(true);

    const blocked = await agent.get('/api/usuarios');
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('CAMBIO_CLAVE_REQUERIDO');
    await agent.get('/api/me').expect(200);

    await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: TEST_PROVISIONAL_PASSWORD, newPassword: FINAL_PASSWORD })
      .expect(204);
    const me = await agent.get('/api/me').expect(200);
    expect(me.body.mustChangePassword).toBe(false);
  });

  it('el cambio de clave aplica la política y exige la clave actual', async () => {
    const admin = await t.sessionFor('admin');
    await admin.post('/api/auth/change-password').send({ currentPassword: 'Mala-1!x', newPassword: 'Nueva-Clave1!' }).expect(400);
    const weak = await admin.post('/api/auth/change-password').send({ currentPassword: FINAL_PASSWORD, newPassword: 'debil' });
    expect(weak.status).toBe(400);
    expect(weak.body.message.length).toBeGreaterThan(1);
  });

  it('el alta de un usuario interno valida la política y deja el cambio obligatorio', async () => {
    const admin = await t.sessionFor('admin');
    const weak = await admin
      .post('/api/usuarios')
      .send({ username: 'nueva.persona', nombre: 'Nora', apellido: 'Nueva', email: null, role: 'CONTADURIA', provisionalPassword: 'abc' });
    expect(weak.status).toBe(400);

    const created = await admin
      .post('/api/usuarios')
      .send({ username: 'nueva.persona', nombre: 'Nora', apellido: 'Nueva', email: 'nora@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'Provisoria-9!' })
      .expect(201);
    expect(created.body.mustChangePassword).toBe(true);

    await admin
      .post('/api/usuarios')
      .send({ username: 'nueva.persona', nombre: 'Otra', apellido: 'Persona', email: null, role: 'CONTADURIA', provisionalPassword: 'Provisoria-9!' })
      .expect(409);

    const login = await t.anonymous().post('/api/auth/login').send({ username: 'nueva.persona', password: 'Provisoria-9!' });
    expect(login.body.mustChangePassword).toBe(true);
  });

  it('un rol sin permiso no accede al endpoint (403) y las claves no se devuelven nunca', async () => {
    const alumno = await t.sessionFor('alumno');
    await alumno.get('/api/usuarios').expect(403);

    const admin = await t.sessionFor('admin');
    const users = await admin.get('/api/usuarios').expect(200);
    expect(JSON.stringify(users.body)).not.toMatch(/hash|salt|clave/i);
  });

  it('bloquea el usuario tras superar los intentos fallidos', async () => {
    await (await t.sessionFor('admin'))
      .post('/api/usuarios')
      .send({ username: 'bloqueable', nombre: 'Blas', apellido: 'Bloqueable', email: null, role: 'CONTADURIA', provisionalPassword: TEST_PROVISIONAL_PASSWORD })
      .expect(201);
    await t.db('TD_PARAMETROS').where({ dsClave: 'clave.intentosMaximos' }).update({ dsValor: '3' });
    const agent = t.anonymous();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await agent.post('/api/auth/login').send({ username: 'bloqueable', password: 'Incorrecta-1!' }).expect(401);
    }
    await agent.post('/api/auth/login').send({ username: 'bloqueable', password: TEST_PROVISIONAL_PASSWORD }).expect(429);

    t.clock.advanceDays(1);
    await agent.post('/api/auth/login').send({ username: 'bloqueable', password: TEST_PROVISIONAL_PASSWORD }).expect(200);
    await t.db('TD_PARAMETROS').where({ dsClave: 'clave.intentosMaximos' }).update({ dsValor: '5' });
  });
});
