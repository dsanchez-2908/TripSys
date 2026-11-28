import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FINAL_PASSWORD, type TestApp, createTestApp } from './support/test-app.js';

describe('recuperación de acceso (e2e)', () => {
  let t: TestApp;

  const tokenFromLastMail = (): string => {
    const match = /restablecer\?token=([\w-]+)/.exec(t.emails.last().text);
    if (!match) throw new Error('El mail no tiene enlace');
    return match[1]!;
  };

  beforeAll(async () => {
    t = await createTestApp();
    await t.db('TD_USUARIOS').where({ dsUsuario: 'alumno' }).update({ dsEmail: 'alumno@escuelatip.test' });
  });
  afterAll(() => t.close());

  it('responde igual exista o no el usuario y solo manda mail a los que existen', async () => {
    t.emails.clear();
    const unknown = await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'no.existe' }).expect(200);
    expect(t.emails.sent).toHaveLength(0);

    const known = await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'alumno' }).expect(200);
    expect(known.body).toEqual(unknown.body);
    expect(t.emails.sent).toHaveLength(1);
    expect(t.emails.last().to).toEqual(['alumno@escuelatip.test']);
    expect(t.emails.last().text).toContain('alumno');
  });

  it('el enlace permite elegir una clave nueva una sola vez', async () => {
    t.clock.advanceMinutes(5);
    t.emails.clear();
    await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'alumno@escuelatip.test' }).expect(200);
    const token = tokenFromLastMail();

    const valid = await t.anonymous().get(`/api/auth/recovery/validate?token=${token}`).expect(200);
    expect(valid.body.username).toBe('alumno');

    await t.anonymous().post('/api/auth/recovery/reset').send({ token, newPassword: 'debil' }).expect(400);
    await t.anonymous().post('/api/auth/recovery/reset').send({ token, newPassword: 'Recuperada-1!' }).expect(204);

    const login = await t.anonymous().post('/api/auth/login').send({ username: 'alumno', password: 'Recuperada-1!' }).expect(200);
    expect(login.body.mustChangePassword).toBe(false);
    await t.anonymous().post('/api/auth/recovery/reset').send({ token, newPassword: 'Otra-Clave-1!' }).expect(400);
    await t.anonymous().post('/api/auth/login').send({ username: 'alumno', password: 'Recuperada-1!' }).expect(200);
    // Se deja la clave del seed para el resto de las pruebas.
    const session = t.anonymous();
    await session.post('/api/auth/login').send({ username: 'alumno', password: 'Recuperada-1!' });
    await session.post('/api/auth/change-password').send({ currentPassword: 'Recuperada-1!', newPassword: FINAL_PASSWORD }).expect(204);
  });

  it('el enlace vence y se limita un pedido por minuto por usuario', async () => {
    t.clock.advanceMinutes(5);
    t.emails.clear();
    await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'alumno' }).expect(200);
    const token = tokenFromLastMail();
    await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'alumno' }).expect(200);
    expect(t.emails.sent).toHaveLength(1);

    t.clock.advanceMinutes(61);
    await t.anonymous().get(`/api/auth/recovery/validate?token=${token}`).expect(400);
  });

  it('un usuario inactivo no recibe enlace', async () => {
    await (await t.sessionFor('admin'))
      .post('/api/usuarios')
      .send({ username: 'inactivo', nombre: 'Ino', apellido: 'Activo', email: 'inactivo@escuelatip.test', role: 'SUPERVISOR', provisionalPassword: 'Provisoria-5!' })
      .expect(201);
    await t.db('TD_USUARIOS').where({ dsUsuario: 'inactivo' }).update({ snActivo: 0 });
    t.emails.clear();
    await t.anonymous().post('/api/auth/recovery/request').send({ identifier: 'inactivo' }).expect(200);
    expect(t.emails.sent).toHaveLength(0);
  });

  it('el pedido de ayuda llega a Administración, que lo atiende y restablece la clave', async () => {
    t.clock.advanceMinutes(5);
    const admin = await t.sessionFor('admin');
    await admin
      .post('/api/usuarios')
      .send({ username: 'olvidado', nombre: 'Olga', apellido: 'Olvido', email: 'olga@escuelatip.test', role: 'SUPERVISOR', provisionalPassword: 'Provisoria-4!' })
      .expect(201);
    t.emails.clear();
    await t.anonymous().post('/api/auth/access-request').send({ nombre: 'Olvidadizo', contacto: '11 5555-0000', identificador: 'olvidado', mensaje: 'No recuerdo ni el usuario' }).expect(201);
    expect(t.emails.last().to).toEqual(['admin@escuelatip.test']);

    await (await t.sessionFor('alumno')).get('/api/solicitudes-acceso').expect(403);
    const pending = (await admin.get('/api/solicitudes-acceso?estado=PENDIENTE').expect(200)).body as Array<{ id: number; nombre: string }>;
    expect(pending.some((item) => item.nombre === 'Olvidadizo')).toBe(true);

    const target = (await admin.get('/api/usuarios?search=olvidado').expect(200)).body[0] as { id: number };
    const request = pending.find((item) => item.nombre === 'Olvidadizo')!;
    await admin.post(`/api/solicitudes-acceso/${request.id}/atender`).send({ provisionalPassword: 'Provisoria-5!' }).expect(400);
    const done = await admin
      .post(`/api/solicitudes-acceso/${request.id}/atender`)
      .send({ usuarioId: target.id, provisionalPassword: 'Provisoria-5!', observacion: 'Se restableció' })
      .expect(200);
    expect(done.body.estado).toBe('ATENDIDA');
    await t.anonymous().post('/api/auth/login').send({ username: 'olvidado', password: 'Provisoria-5!' }).expect(200);
    await admin.post(`/api/solicitudes-acceso/${request.id}/atender`).send({}).expect(400);
  });
});
