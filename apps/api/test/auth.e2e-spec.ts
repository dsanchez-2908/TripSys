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
      .send({ username: 'primer.ingreso', nombre: 'Pía', apellido: 'Ingreso', email: 'pia@escuelatip.test', role: 'SUPERVISOR', provisionalPassword: TEST_PROVISIONAL_PASSWORD })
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
      .send({ username: 'nueva.persona', nombre: 'Nora', apellido: 'Nueva', email: 'nora@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'abc' });
    expect(weak.status).toBe(400);

    const created = await admin
      .post('/api/usuarios')
      .send({ username: 'nueva.persona', nombre: 'Nora', apellido: 'Nueva', email: 'nora@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'Provisoria-9!' })
      .expect(201);
    expect(created.body.mustChangePassword).toBe(true);

    await admin
      .post('/api/usuarios')
      .send({ username: 'nueva.persona', nombre: 'Otra', apellido: 'Persona', email: 'otra@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'Provisoria-9!' })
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
      .send({ username: 'bloqueable', nombre: 'Blas', apellido: 'Bloqueable', email: 'blas@escuelatip.test', role: 'CONTADURIA', provisionalPassword: TEST_PROVISIONAL_PASSWORD })
      .expect(201);
    await t.db('TD_PARAMETROS').where({ dsClave: 'clave.intentosMaximos' }).update({ dsValor: '3' });
    const agent = t.anonymous();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await agent.post('/api/auth/login').send({ username: 'bloqueable', password: 'Incorrecta-1!' }).expect(401);
    }
    await agent.post('/api/auth/login').send({ username: 'bloqueable', password: TEST_PROVISIONAL_PASSWORD }).expect(429);

    t.clock.advanceMinutes(20);
    await agent.post('/api/auth/login').send({ username: 'bloqueable', password: TEST_PROVISIONAL_PASSWORD }).expect(200);
    await t.db('TD_PARAMETROS').where({ dsClave: 'clave.intentosMaximos' }).update({ dsValor: '5' });
  });

  it('al dar de alta un usuario le llega un mail con la clave provisoria y el plazo', async () => {
    t.emails.clear();
    await (await t.sessionFor('admin'))
      .post('/api/usuarios')
      .send({ username: 'con.mail', nombre: 'Marta', apellido: 'Mail', email: 'marta@escuelatip.test', role: 'SUPERVISOR', provisionalPassword: 'Provisoria-7!' })
      .expect(201);
    const mail = t.emails.last();
    expect(mail.to).toEqual(['marta@escuelatip.test']);
    expect(mail.text).toContain('con.mail');
    expect(mail.text).toContain('Provisoria-7!');
    expect(mail.text).toMatch(/hasta el/);
  });

  it('el alta de un usuario sin email válido se rechaza', async () => {
    const admin = await t.sessionFor('admin');
    await admin
      .post('/api/usuarios')
      .send({ username: 'sin.mail', nombre: 'Sin', apellido: 'Mail', email: null, role: 'SUPERVISOR', provisionalPassword: 'Provisoria-7!' })
      .expect(400);
  });

  it('bloquea al usuario que no cambia la clave provisoria en el plazo y el reset lo reactiva', async () => {
    const admin = await t.sessionFor('admin');
    const created = await admin
      .post('/api/usuarios')
      .send({ username: 'tardon', nombre: 'Tito', apellido: 'Tardón', email: 'tito@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'Provisoria-7!' })
      .expect(201);

    const session = t.anonymous();
    await session.post('/api/auth/login').send({ username: 'tardon', password: 'Provisoria-7!' }).expect(200);

    t.clock.advanceDays(2);
    // La sesión abierta deja de valer y el login informa el motivo solo a quien conoce la clave.
    await session.get('/api/me').expect(401);
    const late = await t.anonymous().post('/api/auth/login').send({ username: 'tardon', password: 'Provisoria-7!' });
    expect(late.status).toBe(403);
    expect(late.body.code).toBe('CLAVE_PROVISORIA_VENCIDA');
    await t.anonymous().post('/api/auth/login').send({ username: 'tardon', password: 'Otra-1234!' }).expect(401);

    const listed = (await admin.get('/api/usuarios?search=tardon').expect(200)).body;
    expect(listed[0]).toMatchObject({ active: false, blockReason: 'PLAZO_CLAVE_VENCIDO' });

    t.emails.clear();
    await admin.post(`/api/usuarios/${created.body.id}/reset-password`).send({ provisionalPassword: 'Provisoria-8!' }).expect(204);
    expect(t.emails.last().text).toContain('Provisoria-8!');
    await t.anonymous().post('/api/auth/login').send({ username: 'tardon', password: 'Provisoria-8!' }).expect(200);
  });

  it('quien cambia la clave a tiempo no se bloquea nunca', async () => {
    await (await t.sessionFor('admin'))
      .post('/api/usuarios')
      .send({ username: 'puntual', nombre: 'Pablo', apellido: 'Puntual', email: 'pablo@escuelatip.test', role: 'CONTADURIA', provisionalPassword: 'Provisoria-7!' })
      .expect(201);
    const session = t.anonymous();
    await session.post('/api/auth/login').send({ username: 'puntual', password: 'Provisoria-7!' }).expect(200);
    await session.post('/api/auth/change-password').send({ currentPassword: 'Provisoria-7!', newPassword: FINAL_PASSWORD }).expect(204);
    t.clock.advanceDays(10);
    await session.get('/api/me').expect(200);
  });

  it('la administración de usuarios incluye alumnos y profesores y permite filtrar por rol', async () => {
    const admin = await t.sessionFor('admin');
    const all = (await admin.get('/api/usuarios').expect(200)).body as Array<{ role: string; username: string }>;
    const roles = new Set(all.map((user) => user.role));
    expect(roles.has('ALUMNO')).toBe(true);
    expect(roles.has('PROFESOR')).toBe(true);

    const onlyStudents = (await admin.get('/api/usuarios?role=ALUMNO').expect(200)).body as Array<{ role: string; id: number }>;
    expect(onlyStudents.every((user) => user.role === 'ALUMNO')).toBe(true);

    const student = onlyStudents[0]!;
    await admin.patch(`/api/usuarios/${student.id}`).send({ nombre: 'Cambiado' }).expect(400);
    await admin.patch(`/api/usuarios/${student.id}`).send({ active: true }).expect(200);
  });
});
