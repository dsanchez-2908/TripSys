import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_CUOTAS, GRATUITA, createAlumno, createEdicionAbierta, createPropuesta } from './support/fixtures.js';
import { type Session, type TestApp, createTestApp } from './support/test-app.js';

const REQUISITOS = 'Haber hecho un curso en los últimos 12 meses';
const perfil = { institucion: 'UBA', carrera: 'Lic. en Turismo', estadoAvance: 'Cursando', estudiosPrevios: null, experienciaLaboral: 'Mostrador', intereses: 'Aéreo', otrosDatos: null };

describe('becas: solicitud, evaluación y descuento (e2e)', () => {
  let t: TestApp;
  let admin: Session;
  let supervisor: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
    supervisor = await t.sessionFor('supervisor');
  });
  afterAll(() => t.close());

  async function alumnoConPerfil() {
    const alumno = await createAlumno(admin);
    const session = await t.sessionFor(alumno.username);
    await session.put('/api/mi-legajo/perfil').send(perfil).expect(200);
    return { alumno, session };
  }

  async function edicion(options: { requisitosBeca?: string | null; arancel?: Record<string, unknown>; cupo?: number } = {}) {
    const propuesta = await createPropuesta(admin, { requisitosBeca: options.requisitosBeca === undefined ? REQUISITOS : options.requisitosBeca });
    return createEdicionAbierta(admin, t, propuesta.id, { arancel: options.arancel ?? ARANCEL_CUOTAS, cupo: options.cupo ?? 5 });
  }

  function solicitar(session: Session, edicionId: number) {
    return session.post('/api/autogestion/becas').send({ edicionId, descripcion: 'Hace 6 meses hice el curso de hotelería' });
  }

  async function transferencia(): Promise<number> {
    const medios = (await admin.get('/api/catalogos/medios-pago')).body as { id: number; nombre: string }[];
    return medios.find((item) => item.nombre.startsWith('Transferencia'))!.id;
  }

  it('el alumno ve los requisitos, pide la beca y queda inscripto con la vacante reservada; Admin y Supervisión reciben el aviso', async () => {
    const { id } = await edicion();
    const { session } = await alumnoConPerfil();

    const detalle = (await session.get(`/api/autogestion/propuestas/${id}`).expect(200)).body;
    expect(detalle.requisitosBeca).toBe(REQUISITOS);

    t.emails.clear();
    const solicitud = (await solicitar(session, id).expect(201)).body;
    expect(solicitud).toMatchObject({ estado: 'PENDIENTE', edicionId: id, requisitos: REQUISITOS });
    expect(t.emails.last().to).toEqual(expect.arrayContaining(['admin@escuelatip.test', 'supervisor@escuelatip.test']));
    expect(t.emails.last().text).toContain('hotelería');

    const mias = (await session.get('/api/mis-inscripciones').expect(200)).body as { edicionId: number; estado: string; solicitudBeca: { estado: string } | null }[];
    expect(mias.find((item) => item.edicionId === id)).toMatchObject({ estado: 'PENDIENTE_PAGO', solicitudBeca: { estado: 'PENDIENTE' } });
    await solicitar(session, id).expect(409);
    expect(((await session.get('/api/mis-becas').expect(200)).body as unknown[]).length).toBeGreaterThan(0);
  });

  it('mientras se evalúa no puede informar pagos y la reserva no vence; al aprobar se recalculan las cuotas y la reserva vuelve a correr', async () => {
    const { id } = await edicion();
    const { alumno, session } = await alumnoConPerfil();
    const solicitud = (await solicitar(session, id).expect(201)).body;
    const inscripcionId = (await admin.get(`/api/inscripciones?alumnoId=${alumno.id}`).expect(200)).body[0].id as number;

    const medioId = String(await transferencia());
    const pagoBloqueado = await session
      .post('/api/mis-pagos')
      .field('inscripcionId', String(inscripcionId))
      .field('medioPagoId', medioId)
      .field('importe', '20000')
      .field('fecha', '2026-03-09')
      .attach('comprobante', Buffer.from('%PDF-c'), 'c.pdf');
    expect(pagoBloqueado.status).toBe(409);

    // Pasa más tiempo que la reserva: con la beca en evaluación la vacante sigue.
    t.clock.advanceDays(5);
    await admin.post('/api/inscripciones/barrido').expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcionId}`)).body.estado).toBe('PENDIENTE_PAGO');

    // Solo Admin/Supervisión evalúan.
    await session.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 50 }).expect(403);
    await (await t.sessionFor('contaduria')).post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 50 }).expect(403);
    await supervisor.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 50, monto: 10 }).expect(400);
    await supervisor.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ aplicaA: 'CUOTAS' }).expect(400);

    t.emails.clear();
    const aprobada = (await supervisor.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 50, aplicaA: 'CUOTAS', observacion: 'Cumple' }).expect(200)).body;
    expect(aprobada).toMatchObject({ estado: 'APROBADA', porcentaje: 50, aplicaA: 'CUOTAS', evaluadaPor: expect.any(String) });
    expect(t.emails.last().to).toHaveLength(1);
    expect(t.emails.last().subject).toContain('aprobada');
    expect(t.emails.last().text).toContain('50%');

    const cuotas = (await session.get(`/api/mis-inscripciones/${inscripcionId}`).expect(200)).body.cuotas as { numero: number; importe: number; importeOriginal: number | null; estado: string }[];
    expect(cuotas.map((cuota) => [cuota.numero, cuota.importe, cuota.importeOriginal])).toEqual([
      [0, 20_000, null],
      [1, 25_000, 50_000],
      [2, 25_000, 50_000],
      [3, 25_000, 50_000],
    ]);
    const inscripcion = (await admin.get(`/api/inscripciones/${inscripcionId}`)).body;
    expect(inscripcion.estado).toBe('PENDIENTE_PAGO');
    expect(new Date(inscripcion.reservaVence).getTime()).toBe(t.clock.now().getTime() + 3 * 86_400_000);

    // Ya puede informar el pago de la matrícula y ve el descuento en sus pagos.
    await session
      .post('/api/mis-pagos')
      .field('inscripcionId', String(inscripcionId))
      .field('medioPagoId', medioId)
      .field('importe', '20000')
      .field('fecha', '2026-03-15')
      .attach('comprobante', Buffer.from('%PDF-c'), 'c.pdf')
      .expect(201);
    await supervisor.post(`/api/becas/solicitudes/${solicitud.id}/rechazar`).send({ motivo: 'x' }).expect(409);
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('beca del 100%: no queda nada por pagar, la inscripción se confirma y la cursada se habilita', async () => {
    const { id } = await edicion();
    const { alumno, session } = await alumnoConPerfil();
    const solicitud = (await solicitar(session, id).expect(201)).body;

    t.emails.clear();
    await admin.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 100, aplicaA: 'TODO' }).expect(200);
    const inscripcion = (await admin.get(`/api/inscripciones?alumnoId=${alumno.id}`)).body[0];
    expect(inscripcion).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });
    const cuotas = (await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body as { estado: string }[];
    expect(cuotas.every((cuota) => cuota.estado === 'ANULADA')).toBe(true);
    expect(t.emails.last().text).toContain('nada que pagar');
  });

  it('el rechazo exige motivo, se lo informa al alumno y le devuelve el plazo para pagar el arancel completo', async () => {
    const { id } = await edicion();
    const { alumno, session } = await alumnoConPerfil();
    const solicitud = (await solicitar(session, id).expect(201)).body;

    await admin.post(`/api/becas/solicitudes/${solicitud.id}/rechazar`).send({}).expect(400);
    t.clock.advanceDays(2);
    t.emails.clear();
    const rechazada = (await admin.post(`/api/becas/solicitudes/${solicitud.id}/rechazar`).send({ motivo: 'No acreditó el curso previo' }).expect(200)).body;
    expect(rechazada).toMatchObject({ estado: 'RECHAZADA', motivo: 'No acreditó el curso previo' });
    expect(t.emails.last().text).toContain('No acreditó el curso previo');

    const inscripcion = (await admin.get(`/api/inscripciones?alumnoId=${alumno.id}`)).body[0];
    expect(inscripcion.solicitudBeca).toMatchObject({ estado: 'RECHAZADA', motivo: 'No acreditó el curso previo' });
    expect(new Date(inscripcion.reservaVence).getTime()).toBe(t.clock.now().getTime() + 3 * 86_400_000);
    const cuotas = (await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body as { importe: number }[];
    expect(cuotas.map((cuota) => cuota.importe)).toEqual([20_000, 50_000, 50_000, 50_000]);

    await session.post(`/api/mis-inscripciones/${inscripcion.id}/beca`).send({ descripcion: 'Insisto con el pedido' }).expect(409);
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('no se pide beca si la edición no la ofrece, es gratuita o ya se pagó', async () => {
    const sinBeca = await edicion({ requisitosBeca: null });
    const gratuita = await edicion({ arancel: GRATUITA });
    const { session } = await alumnoConPerfil();
    await solicitar(session, sinBeca.id).expect(400);
    await solicitar(session, gratuita.id).expect(400);
    // No quedó inscripta por el intento fallido.
    expect(((await session.get('/api/mis-inscripciones').expect(200)).body as unknown[]).length).toBe(0);

    const { id } = await edicion();
    const { alumno, session: otra } = await alumnoConPerfil();
    const inscripto = (await otra.post('/api/autogestion/inscripciones').send({ edicionId: id }).expect(201)).body;
    const medioId = String(await transferencia());
    const pago = (
      await otra
        .post('/api/mis-pagos')
        .field('inscripcionId', String(inscripto.id))
        .field('medioPagoId', medioId)
        .field('importe', '20000')
        .field('fecha', '2026-03-09')
        .attach('comprobante', Buffer.from('%PDF-c'), 'c.pdf')
        .expect(201)
    ).body;
    await otra.post(`/api/mis-inscripciones/${inscripto.id}/beca`).send({ descripcion: 'Quiero la beca ahora' }).expect(409);
    await admin.post(`/api/pagos/${pago.id}/aprobar`).expect(200);
    void alumno;
  });

  it('en lista de espera la solicitud conserva el lugar y el descuento aprobado se aplica al obtener la vacante', async () => {
    const { id } = await edicion({ cupo: 1 });
    const ocupante = await createAlumno(admin);
    const ocupa = (await admin.post('/api/inscripciones').send({ alumnoId: ocupante.id, edicionId: id }).expect(201)).body;

    const { alumno, session } = await alumnoConPerfil();
    const solicitud = (await solicitar(session, id).expect(201)).body;
    const enEspera = (await admin.get(`/api/inscripciones?alumnoId=${alumno.id}`)).body[0];
    expect(enEspera).toMatchObject({ estado: 'LISTA_ESPERA', solicitudBeca: { estado: 'PENDIENTE' } });

    await admin.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 20, aplicaA: 'TODO' }).expect(200);
    await admin.post(`/api/inscripciones/${ocupa.id}/cancelar`).send({ motivo: 'Desistió' }).expect(200);

    const promovida = (await admin.get(`/api/inscripciones/${enEspera.id}`)).body;
    expect(promovida.estado).toBe('PENDIENTE_PAGO');
    const cuotas = (await admin.get(`/api/inscripciones/${enEspera.id}/cuotas`)).body as { importe: number; importeOriginal: number | null }[];
    expect(cuotas.map((cuota) => [cuota.importe, cuota.importeOriginal])).toEqual([
      [16_000, 20_000],
      [40_000, 50_000],
      [40_000, 50_000],
      [40_000, 50_000],
    ]);
  });

  it('el listado de solicitudes filtra por estado y la cancelación de la inscripción cancela la solicitud pendiente', async () => {
    const { id } = await edicion();
    const { alumno, session } = await alumnoConPerfil();
    const solicitud = (await solicitar(session, id).expect(201)).body;

    const pendientes = (await supervisor.get('/api/becas/solicitudes?estado=PENDIENTE').expect(200)).body as { id: number }[];
    expect(pendientes.some((item) => item.id === solicitud.id)).toBe(true);
    await session.get('/api/becas/solicitudes').expect(403);

    const inscripcion = (await admin.get(`/api/inscripciones?alumnoId=${alumno.id}`)).body[0];
    await admin.post(`/api/inscripciones/${inscripcion.id}/cancelar`).send({ motivo: 'Desistió' }).expect(200);
    expect((await admin.get(`/api/becas/solicitudes/${solicitud.id}`)).body.estado).toBe('CANCELADA');
    await admin.post(`/api/becas/solicitudes/${solicitud.id}/aprobar`).send({ porcentaje: 10 }).expect(409);
  });
});
