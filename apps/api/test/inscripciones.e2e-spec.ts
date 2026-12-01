import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  ARANCEL_CUOTAS,
  ARANCEL_UNICO,
  GRATUITA,
  createAlumno,
  createEdicionAbierta,
  createPropuesta,
} from './support/fixtures.js';
import { type Session, type TestApp, createTestApp } from './support/test-app.js';

describe('inscripciones: cupo, lista de espera y confirmación (e2e)', () => {
  let t: TestApp;
  let admin: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
  });
  afterAll(() => t.close());

  const enroll = (alumnoId: number, edicionId: number, extra: Record<string, unknown> = {}) =>
    admin.post('/api/inscripciones').send({ alumnoId, edicionId, ...extra });

  async function aluminos(count: number): Promise<number[]> {
    const ids: number[] = [];
    for (let index = 0; index < count; index += 1) ids.push((await createAlumno(admin)).id);
    return ids;
  }

  it('no se inscribe por encima del cupo: al agotarse pasa a lista de espera en orden de llegada', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 2 });
    const [a, b, c, d] = await aluminos(4);

    expect((await enroll(a!, edicionId).expect(201)).body.estado).toBe('CONFIRMADA');
    expect((await enroll(b!, edicionId).expect(201)).body.estado).toBe('CONFIRMADA');
    const waitingC = await enroll(c!, edicionId).expect(201);
    const waitingD = await enroll(d!, edicionId).expect(201);
    expect([waitingC.body.estado, waitingC.body.ordenEspera]).toEqual(['LISTA_ESPERA', 1]);
    expect([waitingD.body.estado, waitingD.body.ordenEspera]).toEqual(['LISTA_ESPERA', 2]);

    const cupo = (await admin.get(`/api/ediciones/${edicionId}`).expect(200)).body;
    expect(cupo).toMatchObject({ ocupados: 2, disponibles: 0, enEspera: 2 });
  });

  it('al liberarse un lugar se promueve al primero de la lista de espera, respetando el orden', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1, arancel: ARANCEL_UNICO });
    const [a, b, c] = await aluminos(3);

    const first = (await enroll(a!, edicionId).expect(201)).body;
    const second = (await enroll(b!, edicionId).expect(201)).body;
    const third = (await enroll(c!, edicionId).expect(201)).body;
    expect([first.estado, second.estado, third.estado]).toEqual(['PENDIENTE_PAGO', 'LISTA_ESPERA', 'LISTA_ESPERA']);

    t.emails.clear();
    await admin.post(`/api/inscripciones/${first.id}/cancelar`).send({ motivo: 'Desistió' }).expect(200);
    expect((await admin.get(`/api/inscripciones/${second.id}`)).body).toMatchObject({ estado: 'PENDIENTE_PAGO', ordenEspera: null });
    expect((await admin.get(`/api/inscripciones/${third.id}`)).body).toMatchObject({ estado: 'LISTA_ESPERA', ordenEspera: 2 });

    // Quien obtiene la vacante recibe un mail para que informe el pago; el resto sigue esperando sin aviso.
    expect(t.emails.sent).toHaveLength(1);
    expect(t.emails.last().to).toEqual([expect.stringContaining('@escuelatip.test')]);
    expect(t.emails.last().subject).toContain('vacante');
    expect(t.emails.last().text).toContain('Tenés hasta el');

    const cuotasPromovida = await admin.get(`/api/inscripciones/${second.id}/cuotas`).expect(200);
    expect(cuotasPromovida.body).toHaveLength(1);
  });

  it('el cupo máximo es opcional: sin cupo no hay límite ni lista de espera, y quitar el cupo libera a quienes esperan', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const libre = await createEdicionAbierta(admin, t, propuestaId, { cupo: null });
    const edicionLibre = (await admin.get(`/api/ediciones/${libre.id}`).expect(200)).body;
    expect(edicionLibre).toMatchObject({ cupoMaximo: null, disponibles: null, enEspera: 0 });

    const alumnos = await aluminos(4);
    for (const alumnoId of alumnos) expect((await enroll(alumnoId, libre.id).expect(201)).body.estado).toBe('CONFIRMADA');
    expect((await admin.get(`/api/ediciones/${libre.id}`)).body).toMatchObject({ ocupados: 4, enEspera: 0, disponibles: null });

    const alumno = await t.sessionFor('alumno');
    const disponibles = (await alumno.get('/api/autogestion/propuestas').expect(200)).body as { edicionId: number; cupo: string }[];
    expect(disponibles.find((item) => item.edicionId === libre.id)?.cupo).toBe('DISPONIBLE');
    expect((await (await t.sessionFor('supervisor')).get('/api/dashboard').expect(200)).body.ocupacion.find((item: { edicionId: number }) => item.edicionId === libre.id).porcentaje).toBeNull();

    // Una edición con cupo fijo y gente esperando se libera al quitar el límite.
    const limitada = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1 });
    const [a, b] = await aluminos(2);
    await enroll(a!, limitada.id).expect(201);
    const enEspera = (await enroll(b!, limitada.id).expect(201)).body;
    expect(enEspera.estado).toBe('LISTA_ESPERA');
    await admin.patch(`/api/ediciones/${limitada.id}`).send({ cupoMaximo: null }).expect(200);
    expect((await admin.get(`/api/inscripciones/${enEspera.id}`)).body.estado).toBe('CONFIRMADA');
    await admin.patch(`/api/ediciones/${limitada.id}`).send({ cupoMaximo: -1 }).expect(400);
  });

  it('agrupa las ediciones con alumnos en espera por propuesta y expone sus contactos', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const uno = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1 });
    const dos = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1 });
    const [a, b, c, d] = await aluminos(4);
    await enroll(a!, uno.id).expect(201);
    await enroll(b!, uno.id).expect(201);
    await enroll(c!, dos.id).expect(201);
    await enroll(d!, dos.id).expect(201);

    const supervisor = await t.sessionFor('supervisor');
    const resumen = (await supervisor.get('/api/inscripciones/lista-espera/resumen').expect(200)).body as { propuestaId: number; totalEnEspera: number; ediciones: { edicionId: number; enEspera: number }[] }[];
    const grupo = resumen.find((item) => item.propuestaId === propuestaId)!;
    expect(grupo.totalEnEspera).toBe(2);
    expect(grupo.ediciones.map((edicion) => edicion.edicionId).sort()).toEqual([uno.id, dos.id].sort());

    const contactos = (await supervisor.get(`/api/inscripciones/lista-espera/contactos?propuestaId=${propuestaId}`).expect(200)).body as { email: string | null; orden: number }[];
    expect(contactos).toHaveLength(2);
    expect(contactos.every((contacto) => contacto.email?.endsWith('@escuelatip.test'))).toBe(true);
    await (await t.sessionFor('contaduria')).get('/api/inscripciones/lista-espera/resumen').expect(403);
  });

  it('con inscripciones simultáneas nunca se supera el cupo (concurrencia)', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 3 });
    const alumnos = await aluminos(8);

    const responses = await Promise.all(alumnos.map((alumnoId) => enroll(alumnoId, edicionId)));
    expect(responses.every((response) => response.status === 201)).toBe(true);

    const confirmed = responses.filter((response) => response.body.estado === 'CONFIRMADA');
    const waiting = responses.filter((response) => response.body.estado === 'LISTA_ESPERA');
    expect(confirmed).toHaveLength(3);
    expect(waiting).toHaveLength(5);
    expect(new Set(waiting.map((response) => response.body.ordenEspera)).size).toBe(5);

    const cupo = (await admin.get(`/api/ediciones/${edicionId}`)).body;
    expect(cupo).toMatchObject({ ocupados: 3, enEspera: 5 });
  });

  it('si la lista de espera está deshabilitada y no hay cupo, responde 409', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1 });
    await admin.patch(`/api/ediciones/${edicionId}`).send({ listaEspera: false }).expect(200);
    const [a, b] = await aluminos(2);
    await enroll(a!, edicionId).expect(201);
    await enroll(b!, edicionId).expect(409);
  });

  it('subir el cupo promueve automáticamente a quienes esperaban', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 1 });
    const [a, b, c] = await aluminos(3);
    await enroll(a!, edicionId).expect(201);
    const waitingB = (await enroll(b!, edicionId).expect(201)).body;
    const waitingC = (await enroll(c!, edicionId).expect(201)).body;

    await admin.patch(`/api/ediciones/${edicionId}`).send({ cupoMaximo: 2 }).expect(200);
    expect((await admin.get(`/api/inscripciones/${waitingB.id}`)).body.estado).toBe('CONFIRMADA');
    expect((await admin.get(`/api/inscripciones/${waitingC.id}`)).body.estado).toBe('LISTA_ESPERA');
  });

  it('no se inscribe dos veces a la misma edición ni fuera de la ventana de inscripción', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 5 });
    const [a] = await aluminos(1);
    await enroll(a!, edicionId).expect(201);
    await enroll(a!, edicionId).expect(409);

    t.clock.set('2026-04-15T12:00:00Z');
    const [b] = await aluminos(1);
    await enroll(b!, edicionId).expect(400);
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('el estado Activo/Inactivo del alumno se deriva de sus inscripciones', async () => {
    const { id: propuestaId } = await createPropuesta(admin);
    const { id: edicionId } = await createEdicionAbierta(admin, t, propuestaId, { cupo: 5 });
    const [alumnoId] = await aluminos(1);
    const estado = async () => (await admin.get(`/api/alumnos/${alumnoId}`)).body.estado;

    expect(await estado()).toBe('INACTIVO');
    const inscripcion = (await enroll(alumnoId!, edicionId).expect(201)).body;
    expect(await estado()).toBe('ACTIVO');
    await admin.post(`/api/inscripciones/${inscripcion.id}/cancelar`).send({ motivo: 'Baja' }).expect(200);
    expect(await estado()).toBe('INACTIVO');

    const nueva = (await enroll(alumnoId!, edicionId).expect(201)).body;
    await admin.post(`/api/inscripciones/${nueva.id}/cerrar`).send({ estado: 'FINALIZADA' }).expect(200);
    expect(await estado()).toBe('INACTIVO');
    const trayectoria = (await admin.get(`/api/alumnos/${alumnoId}/trayectoria`).expect(200)).body;
    expect([trayectoria.finalizadas.length, trayectoria.canceladas.length, trayectoria.activas.length]).toEqual([1, 1, 0]);
  });

  it('una inscripción con arancel queda pendiente de pago; una gratuita o con beca total se confirma directo', async () => {
    const paid = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: ARANCEL_CUOTAS });
    const free = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: GRATUITA });
    const [a, b, c] = await aluminos(3);
    const becas = (await admin.get('/api/catalogos/becas')).body;
    const becaTotal = becas.find((beca: { porcentaje: number }) => beca.porcentaje === 100);

    const pendiente = (await enroll(a!, paid.id).expect(201)).body;
    expect(pendiente).toMatchObject({ estado: 'PENDIENTE_PAGO', cursadaHabilitada: false });
    const cuotas = (await admin.get(`/api/inscripciones/${pendiente.id}/cuotas`)).body;
    expect(cuotas.map((cuota: { numero: number; importe: number }) => [cuota.numero, cuota.importe])).toEqual([
      [0, 20_000],
      [1, 50_000],
      [2, 50_000],
      [3, 50_000],
    ]);

    expect((await enroll(b!, free.id).expect(201)).body).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });
    expect((await enroll(c!, paid.id, { becaId: becaTotal.id }).expect(201)).body.estado).toBe('CONFIRMADA');
  });

  it('la reserva sin pago vence: se libera el lugar y se promueve a la lista de espera', async () => {
    const { id: edicionId } = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { cupo: 1, arancel: ARANCEL_UNICO });
    const [a, b] = await aluminos(2);
    const reserva = (await enroll(a!, edicionId).expect(201)).body;
    const espera = (await enroll(b!, edicionId).expect(201)).body;
    expect(reserva.reservaVence).not.toBeNull();

    t.clock.advanceDays(2);
    expect((await admin.post('/api/inscripciones/barrido').expect(200)).body.reservasLiberadas).toBe(0);

    t.clock.advanceDays(2);
    expect((await admin.post('/api/inscripciones/barrido').expect(200)).body.reservasLiberadas).toBeGreaterThanOrEqual(1);
    expect((await admin.get(`/api/inscripciones/${reserva.id}`)).body).toMatchObject({ estado: 'CANCELADA', motivoCierre: 'Reserva vencida sin pago' });
    expect((await admin.get(`/api/inscripciones/${espera.id}`)).body.estado).toBe('PENDIENTE_PAGO');
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('cancelar una edición cancela sus inscripciones vigentes', async () => {
    const { id: edicionId } = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { cupo: 5 });
    const [a] = await aluminos(1);
    const inscripcion = (await enroll(a!, edicionId).expect(201)).body;
    await admin.put(`/api/ediciones/${edicionId}/estado`).send({ estado: 'CANCELADA' }).expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body).toMatchObject({ estado: 'CANCELADA', motivoCierre: 'Edición cancelada' });
  });
});

describe('inscripción flexible: componentes con cupo propio (e2e)', () => {
  let t: TestApp;
  let admin: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
  });
  afterAll(() => t.close());

  it('el alumno elige componentes sujetos a cupo, con lista de espera y promoción al liberarse un lugar', async () => {
    const propuesta = await createPropuesta(admin, { modoInscripcion: 'FLEXIBLE' });
    const componente = (await admin.post(`/api/propuestas/${propuesta.id}/componentes`).send({ nombre: 'Aéreo' }).expect(201)).body;
    const edicion = await createEdicionAbierta(admin, t, propuesta.id, { cupo: 10 });
    const oferta = (await admin.post(`/api/ediciones/${edicion.id}/componentes`).send({ componenteId: componente.id, cupoMaximo: 1 }).expect(201)).body;

    const inscripciones: number[] = [];
    for (let index = 0; index < 2; index += 1) {
      const alumno = await createAlumno(admin);
      inscripciones.push((await admin.post('/api/inscripciones').send({ alumnoId: alumno.id, edicionId: edicion.id }).expect(201)).body.id);
    }

    const first = (await admin.post(`/api/inscripciones/${inscripciones[0]}/componentes`).send({ ofertaId: oferta.id }).expect(201)).body;
    const second = (await admin.post(`/api/inscripciones/${inscripciones[1]}/componentes`).send({ ofertaId: oferta.id }).expect(201)).body;
    expect(first[0].estado).toBe('CONFIRMADA');
    expect(second[0]).toMatchObject({ estado: 'LISTA_ESPERA', ordenEspera: 1 });
    await admin.post(`/api/inscripciones/${inscripciones[0]}/componentes`).send({ ofertaId: oferta.id }).expect(409);

    await admin.delete(`/api/inscripciones/${inscripciones[0]}/componentes/${first[0].id}`).expect(200);
    const promoted = (await admin.get(`/api/inscripciones/${inscripciones[1]}/componentes`).expect(200)).body;
    expect(promoted[0].estado).toBe('CONFIRMADA');

    const result = (await admin.patch(`/api/inscripciones/${inscripciones[1]}/componentes/${promoted[0].id}`).send({ estado: 'APROBADA' }).expect(200)).body;
    expect(result[0].estado).toBe('APROBADA');
  });

  it('una propuesta de inscripción cerrada no admite elegir componentes', async () => {
    const propuesta = await createPropuesta(admin);
    const edicion = await createEdicionAbierta(admin, t, propuesta.id);
    const alumno = await createAlumno(admin);
    const inscripcion = (await admin.post('/api/inscripciones').send({ alumnoId: alumno.id, edicionId: edicion.id }).expect(201)).body;
    await admin.post(`/api/inscripciones/${inscripcion.id}/componentes`).send({ ofertaId: 1 }).expect(400);
  });
});
