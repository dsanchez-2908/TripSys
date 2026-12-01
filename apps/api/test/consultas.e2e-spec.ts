import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GRATUITA, createAlumno, createEdicionAbierta, createPropuesta } from './support/fixtures.js';
import { type Session, type TestApp, createTestApp } from './support/test-app.js';

describe('consultas de los alumnos sobre una propuesta (e2e)', () => {
  let t: TestApp;
  let admin: Session;
  let supervisor: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
    supervisor = await t.sessionFor('supervisor');
  });
  afterAll(() => t.close());

  async function edicion(propuestaConsultas?: string, edicionConsultas?: string | null) {
    const propuesta = await createPropuesta(admin, propuestaConsultas ? { consultas: propuestaConsultas } : {});
    const { id } = await createEdicionAbierta(admin, t, propuesta.id, { arancel: GRATUITA, cupo: 20 });
    if (edicionConsultas !== undefined) await admin.patch(`/api/ediciones/${id}`).send({ consultas: edicionConsultas }).expect(200);
    return { id, propuestaId: propuesta.id };
  }

  async function alumno() {
    const nuevo = await createAlumno(admin, 'Carla');
    return { ...nuevo, session: await t.sessionFor(nuevo.username) };
  }

  const preguntar = (session: Session, edicionId: number, pregunta = '¿Hay que llevar notebook?') =>
    session.post(`/api/autogestion/propuestas/${edicionId}/consultas`).send({ pregunta });

  it('por defecto las consultas están deshabilitadas; se habilitan por propuesta y la edición puede sobrescribir', async () => {
    const sin = await edicion();
    const publicas = await edicion('PUBLICAS');
    const heredada = await edicion('PUBLICAS', null);
    const propia = await edicion('PUBLICAS', 'PRIVADAS');
    const { session } = await alumno();

    const lista = (await session.get('/api/autogestion/propuestas').expect(200)).body as { edicionId: number; consultas: string }[];
    const modo = (id: number) => lista.find((item) => item.edicionId === id)?.consultas;
    expect([modo(sin.id), modo(publicas.id), modo(heredada.id), modo(propia.id)]).toEqual(['DESHABILITADAS', 'PUBLICAS', 'PUBLICAS', 'PRIVADAS']);

    expect((await admin.get(`/api/ediciones/${propia.id}`)).body.consultas).toBe('PRIVADAS');
    expect((await admin.get(`/api/propuestas/${publicas.propuestaId}`)).body.consultas).toBe('PUBLICAS');
    await admin.patch(`/api/ediciones/${propia.id}`).send({ consultas: 'cualquiera' }).expect(400);

    await preguntar(session, sin.id).expect(400);
    expect((await session.get(`/api/autogestion/propuestas/${sin.id}/consultas`).expect(200)).body).toEqual({ modo: 'DESHABILITADAS', consultas: [] });
  });

  it('consultas públicas: todos ven las respondidas de otros (con el nombre abreviado), pero no las pendientes', async () => {
    const { id } = await edicion('PUBLICAS');
    const ana = await alumno();
    const beto = await alumno();

    t.emails.clear();
    const pregunta = (await preguntar(ana.session, id, '¿Cuándo empieza el módulo de GDS?').expect(201)).body;
    expect(pregunta).toMatchObject({ estado: 'PENDIENTE', esMia: true, respuesta: null });
    // Llega a la bandeja y por mail a Administración y Supervisión.
    expect(t.emails.last().to).toEqual(expect.arrayContaining(['admin@escuelatip.test', 'supervisor@escuelatip.test']));
    expect(t.emails.last().text).toContain('GDS');

    expect((await beto.session.get(`/api/autogestion/propuestas/${id}/consultas`).expect(200)).body.consultas).toEqual([]);
    expect((await ana.session.get(`/api/autogestion/propuestas/${id}/consultas`).expect(200)).body.consultas).toHaveLength(1);

    const bandeja = (await supervisor.get('/api/consultas?estado=PENDIENTE').expect(200)).body as { id: number; propuesta: string; pregunta: string }[];
    const enBandeja = bandeja.find((item) => item.id === pregunta.id)!;
    expect(enBandeja.pregunta).toContain('GDS');
    expect((await admin.get('/api/consultas/pendientes/total').expect(200)).body.total).toBeGreaterThanOrEqual(1);

    t.emails.clear();
    await supervisor.post(`/api/consultas/${pregunta.id}/responder`).send({}).expect(400);
    const respondida = (await supervisor.post(`/api/consultas/${pregunta.id}/responder`).send({ respuesta: 'Empieza el 15 de abril.' }).expect(200)).body;
    expect(respondida).toMatchObject({ estado: 'RESPONDIDA', respuesta: 'Empieza el 15 de abril.', respondidaPor: expect.any(String) });
    expect(t.emails.last().to).toEqual([`${ana.username}@escuelatip.test`]);
    expect(t.emails.last().text).toContain('públicas');

    const deBeto = (await beto.session.get(`/api/autogestion/propuestas/${id}/consultas`).expect(200)).body.consultas as { esMia: boolean; autor: string | null; respuesta: string }[];
    expect(deBeto).toHaveLength(1);
    expect(deBeto[0]).toMatchObject({ esMia: false, respuesta: 'Empieza el 15 de abril.' });
    expect(deBeto[0]!.autor).toMatch(/^Carla \w\.$/);
    expect(JSON.stringify(deBeto)).not.toContain(ana.dni);

    // La moderación la retira de la vista de los demás.
    await admin.post(`/api/consultas/${pregunta.id}/descartar`).expect(200);
    expect((await beto.session.get(`/api/autogestion/propuestas/${id}/consultas`)).body.consultas).toEqual([]);
    await admin.post(`/api/consultas/${pregunta.id}/responder`).send({ respuesta: 'otra' }).expect(409);
    await admin.post(`/api/consultas/${pregunta.id}/descartar`).expect(409);
  });

  it('consultas privadas: solo quien pregunta ve su pregunta y la respuesta', async () => {
    const { id } = await edicion('PRIVADAS');
    const ana = await alumno();
    const beto = await alumno();

    const pregunta = (await preguntar(ana.session, id).expect(201)).body;
    await admin.post(`/api/consultas/${pregunta.id}/responder`).send({ respuesta: 'Sí, traigan notebook.' }).expect(200);

    const propias = (await ana.session.get(`/api/autogestion/propuestas/${id}/consultas`).expect(200)).body;
    expect(propias.modo).toBe('PRIVADAS');
    expect(propias.consultas[0]).toMatchObject({ esMia: true, estado: 'RESPONDIDA', respuesta: 'Sí, traigan notebook.', autor: null });
    expect((await beto.session.get(`/api/autogestion/propuestas/${id}/consultas`).expect(200)).body.consultas).toEqual([]);

    // Al corregir la respuesta el alumno recibe la nueva.
    await admin.post(`/api/consultas/${pregunta.id}/responder`).send({ respuesta: 'Solo si el docente lo pide.' }).expect(200);
    expect((await ana.session.get(`/api/autogestion/propuestas/${id}/consultas`)).body.consultas[0].respuesta).toBe('Solo si el docente lo pide.');
  });

  it('valida la pregunta, limita las pendientes y solo Administración y Supervisión atienden la bandeja', async () => {
    const { id } = await edicion('PUBLICAS');
    const { session } = await alumno();

    await preguntar(session, id, 'hola').expect(400);
    await preguntar(session, id, '   ').expect(400);
    for (let index = 0; index < 3; index += 1) await preguntar(session, id, `Consulta número ${index + 1} sobre horarios`).expect(201);
    expect((await preguntar(session, id, 'Una consulta más sobre horarios')).status).toBe(409);

    await session.get('/api/consultas').expect(403);
    await (await t.sessionFor('contaduria')).get('/api/consultas').expect(403);
    await (await t.sessionFor('profesor')).get('/api/consultas').expect(403);
    await t.anonymous().get('/api/consultas').expect(401);
    await supervisor.get('/api/consultas/999999').expect(404);

    const filtradas = (await admin.get(`/api/consultas?edicionId=${id}&search=horarios`).expect(200)).body as unknown[];
    expect(filtradas).toHaveLength(3);
  });

  it('el alumno no accede a las consultas de una edición que no puede ver y el dashboard cuenta las pendientes', async () => {
    const { session } = await alumno();
    await session.get('/api/autogestion/propuestas/999999/consultas').expect(404);
    await preguntar(session, 999999).expect(404);
    const dashboard = (await admin.get('/api/dashboard').expect(200)).body;
    expect(dashboard.consultasPendientes).toEqual(expect.objectContaining({ total: expect.any(Number), ultimas: expect.any(Array) }));
    expect((await supervisor.get('/api/dashboard').expect(200)).body.consultasPendientes).toBeDefined();
  });
});
