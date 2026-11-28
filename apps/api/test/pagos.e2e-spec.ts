import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_CUOTAS, ARANCEL_UNICO, createAlumno, createEdicionAbierta, createPropuesta } from './support/fixtures.js';
import { type Session, type TestApp, createTestApp } from './support/test-app.js';

describe('pagos, facturación y tolerancia (e2e)', () => {
  let t: TestApp;
  let admin: Session;
  let contaduria: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
    contaduria = await t.sessionFor('contaduria');
  });
  afterAll(() => t.close());

  async function medio(nombre: string): Promise<number> {
    const medios = (await admin.get('/api/catalogos/medios-pago')).body as { id: number; nombre: string }[];
    return medios.find((item) => item.nombre.startsWith(nombre))!.id;
  }

  async function inscripto(options: { arancel?: Record<string, unknown>; cupo?: number } = {}) {
    const edicion = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: options.arancel ?? ARANCEL_UNICO, cupo: options.cupo ?? 5 });
    const alumno = await createAlumno(admin);
    const inscripcion = (await admin.post('/api/inscripciones').send({ alumnoId: alumno.id, edicionId: edicion.id }).expect(201)).body;
    const session = await t.sessionFor(alumno.username);
    return { edicion, alumno, inscripcion, session };
  }

  function informar(session: Session, fields: Record<string, string | number | boolean>, file: Buffer | null = Buffer.from('%PDF-comprobante')) {
    let req = session.post('/api/mis-pagos');
    for (const [key, value] of Object.entries(fields)) req = req.field(key, String(value));
    return file ? req.attach('comprobante', file, 'comprobante.pdf') : req;
  }

  const baseFields = async (inscripcionId: number, importe = 80_000) => ({
    inscripcionId,
    medioPagoId: await medio('Transferencia'),
    importe,
    fecha: '2026-03-09',
  });

  it('el alumno informa el pago con comprobante: queda pendiente, avisa por email y la inscripción NO se confirma hasta aprobarlo', async () => {
    const { inscripcion, session } = await inscripto();
    t.emails.clear();

    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;
    expect(pago).toMatchObject({ estado: 'PENDIENTE', importe: 80_000, tieneComprobante: true, registradoManual: false });
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.estado).toBe('PENDIENTE_PAGO');

    const email = t.emails.last();
    expect(email.to).toEqual(expect.arrayContaining(['admin@escuelatip.test', 'contaduria@escuelatip.test']));
    expect(email.text).toContain(pago.alumno);
    expect(email.text).toContain(pago.propuesta);
    expect(email.text).toContain('09/03/2026');
    expect(email.html).toContain(`/pagos/${pago.id}/validar`);
    expect(email.attachments?.[0]?.filename).toBe('comprobante.pdf');
  });

  it('el link del email no aprueba nada sin autenticación; solo Administración/Contaduría validan', async () => {
    const { inscripcion, session } = await inscripto();
    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;

    await t.anonymous().get(`/api/pagos/${pago.id}`).expect(401);
    await t.anonymous().post(`/api/pagos/${pago.id}/aprobar`).expect(401);
    await session.post(`/api/pagos/${pago.id}/aprobar`).expect(403);
    await (await t.sessionFor('supervisor')).post(`/api/pagos/${pago.id}/aprobar`).expect(403);
    expect((await admin.get(`/api/pagos/${pago.id}`)).body.estado).toBe('PENDIENTE');
  });

  it('al aprobar el pago se confirma la inscripción, se habilita la cursada y el alumno queda Activo', async () => {
    const { alumno, inscripcion, session } = await inscripto();
    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;

    const aprobado = (await contaduria.post(`/api/pagos/${pago.id}/aprobar`).expect(200)).body;
    expect(aprobado).toMatchObject({ estado: 'APROBADO', validadoPor: expect.stringContaining('Contaduría') });
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body[0].estado).toBe('PAGADA');
    expect((await admin.get(`/api/alumnos/${alumno.id}`)).body.estado).toBe('ACTIVO');
    await admin.post(`/api/pagos/${pago.id}/aprobar`).expect(409);
  });

  it('el rechazo registra el motivo, notifica al alumno y deja la inscripción sin confirmar; puede volver a informar', async () => {
    const { alumno, inscripcion, session } = await inscripto();
    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;
    t.emails.clear();

    await admin.post(`/api/pagos/${pago.id}/rechazar`).send({}).expect(400);
    const rechazado = (await admin.post(`/api/pagos/${pago.id}/rechazar`).send({ motivo: 'El importe no coincide' }).expect(200)).body;
    expect(rechazado).toMatchObject({ estado: 'RECHAZADO', motivoRechazo: 'El importe no coincide' });
    expect(t.emails.last().to).toEqual([`${alumno.username}@escuelatip.test`]);
    expect(t.emails.last().text).toContain('El importe no coincide');
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.estado).toBe('PENDIENTE_PAGO');

    const segundo = await informar(session, await baseFields(inscripcion.id)).expect(201);
    expect(segundo.body.estado).toBe('PENDIENTE');
    await informar(session, await baseFields(inscripcion.id)).expect(409);
  });

  it('dos validaciones simultáneas del mismo pago: solo una prospera', async () => {
    const { inscripcion, session } = await inscripto();
    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;
    const [first, second] = await Promise.all([admin.post(`/api/pagos/${pago.id}/aprobar`), contaduria.post(`/api/pagos/${pago.id}/aprobar`)]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
  });

  it('el efectivo y la tarjeta los registra Contaduría/Administración en persona y quedan aprobados', async () => {
    const { inscripcion, session } = await inscripto();
    const efectivo = await medio('Efectivo');

    await informar(session, { ...(await baseFields(inscripcion.id)), medioPagoId: efectivo }, null).expect(400);
    await informar(session, await baseFields(inscripcion.id), null).expect(400);

    const manual = await contaduria
      .post('/api/pagos/manual')
      .field('inscripcionId', inscripcion.id)
      .field('medioPagoId', efectivo)
      .field('importe', 80_000)
      .field('fecha', '2026-03-10')
      .expect(201);
    expect(manual.body).toMatchObject({ estado: 'APROBADO', registradoManual: true, tieneComprobante: false });
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.estado).toBe('CONFIRMADA');
  });

  it('un alumno no ve ni informa pagos de otro alumno', async () => {
    const owner = await inscripto();
    const other = await inscripto();
    const pago = (await informar(owner.session, await baseFields(owner.inscripcion.id)).expect(201)).body;

    await informar(other.session, await baseFields(owner.inscripcion.id)).expect(404);
    await other.session.get(`/api/mis-pagos/${pago.id}/comprobante`).expect(404);
    const comprobante = await owner.session.get(`/api/mis-pagos/${pago.id}/comprobante`).expect(200);
    expect(comprobante.headers['content-type']).toContain('application/pdf');
    await contaduria.get(`/api/pagos/${pago.id}/comprobante`).expect(200);
    expect((await other.session.get('/api/mi-legajo/pagos').expect(200)).body.pagos).toEqual([]);
  });

  it('solicitar factura exige datos válidos; Contaduría ve las pendientes y las marca como gestionadas', async () => {
    const { inscripcion, session } = await inscripto();
    const factura = { tipoComprobante: 'Factura B', razonSocial: 'Alma Alumna', tipoDocumento: 'CUIL', numeroDocumento: '20-12345678-6', domicilioFiscal: 'Av. Siempre Viva 742' };

    const invalida = await informar(session, { ...(await baseFields(inscripcion.id)), solicitaFactura: true, factura: JSON.stringify({ ...factura, numeroDocumento: '20-12345678-5' }) });
    expect(invalida.status).toBe(400);
    await informar(session, { ...(await baseFields(inscripcion.id)), solicitaFactura: true }).expect(400);

    const pago = (await informar(session, { ...(await baseFields(inscripcion.id)), solicitaFactura: true, factura: JSON.stringify(factura) }).expect(201)).body;
    expect(pago).toMatchObject({ solicitaFactura: true, facturaEstado: 'PENDIENTE' });

    const pendientes = (await contaduria.get('/api/facturas?estado=PENDIENTE').expect(200)).body as { id: number; pagoId: number; numeroDocumento: string }[];
    const solicitud = pendientes.find((item) => item.pagoId === pago.id)!;
    expect(solicitud.numeroDocumento).toBe('20123456786');

    // Mientras el pago no esté aprobado no se factura; sin archivo tampoco.
    await contaduria.post(`/api/facturas/${solicitud.id}/archivo`).attach('factura', Buffer.from('%PDF-1.4 factura'), 'factura.pdf').expect(409);
    await contaduria.post(`/api/pagos/${pago.id}/aprobar`).expect(200);
    await contaduria.post(`/api/facturas/${solicitud.id}/archivo`).field('observacion', 'x').expect(400);
    await contaduria.post(`/api/facturas/${solicitud.id}/archivo`).attach('factura', Buffer.from('MZ'), 'factura.exe').expect(400);
    await session.get(`/api/mis-pagos/${pago.id}/factura`).expect(404);

    t.emails.clear();
    const gestionada = (
      await contaduria.post(`/api/facturas/${solicitud.id}/archivo`).field('observacion', 'Emitida en AFIP').attach('factura', Buffer.from('%PDF-1.4 factura'), 'FA-0001-123.pdf').expect(200)
    ).body;
    expect(gestionada).toMatchObject({ estado: 'GESTIONADA', observacion: 'Emitida en AFIP', archivoNombre: 'FA-0001-123.pdf', archivoDisponible: true });
    expect(t.emails.last().subject).toContain('factura');
    expect(t.emails.last().to).toHaveLength(1);
    expect(((await contaduria.get('/api/facturas?estado=PENDIENTE')).body as { id: number }[]).some((item) => item.id === solicitud.id)).toBe(false);

    const descarga = await session.get(`/api/mis-pagos/${pago.id}/factura`).expect(200);
    expect(descarga.headers['content-type']).toContain('application/pdf');
    await contaduria.get(`/api/pagos/${pago.id}/factura`).expect(200);
    const mios = (await session.get('/api/mi-legajo/pagos').expect(200)).body.pagos as { id: number; facturaDisponible: boolean }[];
    expect(mios.find((item) => item.id === pago.id)?.facturaDisponible).toBe(true);

    // Otro alumno no puede bajarla.
    const other = await inscripto();
    await other.session.get(`/api/mis-pagos/${pago.id}/factura`).expect(404);
  });

  it('el alumno ve el alias/CBU configurado y Configuración valida su formato', async () => {
    const { session } = await inscripto();
    expect((await session.get('/api/autogestion/datos-transferencia').expect(200)).body).toEqual({ alias: null, cbu: null, titular: null, banco: null });
    await admin.put('/api/parametros/pago.cbu').send({ value: '123' }).expect(400);
    await admin.put('/api/parametros/pago.alias').send({ value: 'mal alias!' }).expect(400);
    await admin.put('/api/parametros/pago.cbu').send({ value: '0123456789012345678901' }).expect(200);
    await admin.put('/api/parametros/pago.alias').send({ value: 'tip.travel.escuela' }).expect(200);
    expect((await session.get('/api/autogestion/datos-transferencia').expect(200)).body).toMatchObject({ alias: 'tip.travel.escuela', cbu: '0123456789012345678901' });
    await admin.put('/api/parametros/pago.cbu').send({ value: '' }).expect(200);
    await admin.put('/api/parametros/pago.alias').send({ value: '' }).expect(200);
  });

  it('consulta avanzada de pagos: filtra por rango, estado, alumno y factura, y exporta CSV', async () => {
    const { inscripcion, session } = await inscripto();
    const pago = (await informar(session, { ...(await baseFields(inscripcion.id)), solicitaFactura: true, factura: JSON.stringify({ tipoComprobante: 'Factura B', razonSocial: 'Alma', tipoDocumento: 'CUIL', numeroDocumento: '20-12345678-6' }) }).expect(201)).body;

    const filtrados = (await contaduria.get(`/api/pagos?estado=PENDIENTE&solicitaFactura=true&facturaEstado=PENDIENTE&desde=2000-01-01&hasta=2100-01-01&importeDesde=1&alumno=${encodeURIComponent(pago.dni)}`).expect(200)).body as { id: number }[];
    expect(filtrados.map((item) => item.id)).toEqual([pago.id]);
    expect((await contaduria.get(`/api/pagos?alumnoId=${pago.alumnoId}&facturaEstado=SIN_SOLICITUD`).expect(200)).body).toEqual([]);
    expect((await contaduria.get(`/api/pagos?alumnoId=${pago.alumnoId}&manual=true`).expect(200)).body).toEqual([]);
    expect((await contaduria.get(`/api/pagos?alumnoId=${pago.alumnoId}&importeDesde=999999999`).expect(200)).body).toEqual([]);

    const csv = await contaduria.get(`/api/pagos/export?alumnoId=${pago.alumnoId}`).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain(pago.alumno);
    await session.get('/api/pagos/export').expect(403);
  });

  it('tolerancia de pago en cuotas: pasados los días de gracia se deshabilita la cursada y se rehabilita al pagar', async () => {
    const { inscripcion, session } = await inscripto({ arancel: ARANCEL_CUOTAS });
    const cuotas = (await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body as { id: number; numero: number; vencimiento: string }[];
    expect(cuotas.map((cuota) => [cuota.numero, cuota.vencimiento])).toEqual([
      [0, '2026-03-10'],
      [1, '2026-04-10'],
      [2, '2026-05-10'],
      [3, '2026-06-10'],
    ]);

    const matricula = cuotas[0]!;
    const pagoMatricula = (await informar(session, { ...(await baseFields(inscripcion.id, 20_000)), cuotaId: matricula.id }).expect(201)).body;
    await admin.post(`/api/pagos/${pagoMatricula.id}/aprobar`).expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });

    t.clock.set('2026-04-15T12:00:00Z');
    await admin.post('/api/inscripciones/barrido').expect(200);
    const enGracia = (await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body.find((cuota: { numero: number }) => cuota.numero === 1);
    expect(enGracia.condicion).toBe('EN_GRACIA');
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.cursadaHabilitada).toBe(true);

    t.clock.set('2026-04-16T12:00:00Z');
    await admin.post('/api/inscripciones/barrido').expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.cursadaHabilitada).toBe(false);
    const vencidas = (await contaduria.get('/api/cuotas/vencidas').expect(200)).body as { inscripcionId: number; condicion: string }[];
    expect(vencidas.find((cuota) => cuota.inscripcionId === inscripcion.id)?.condicion).toBe('VENCIDA');

    const cuotaAbril = cuotas[1]!;
    const pagoAbril = (await informar(session, { ...(await baseFields(inscripcion.id, 50_000)), cuotaId: cuotaAbril.id, fecha: '2026-03-10' }).expect(201)).body;
    await admin.post(`/api/pagos/${pagoAbril.id}/aprobar`).expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.cursadaHabilitada).toBe(true);
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('los días de tolerancia son un parámetro: con 0 días la cuota vence al día siguiente', async () => {
    await admin.put('/api/parametros/pago.toleranciaDias').send({ value: '0' }).expect(200);
    const { inscripcion, session } = await inscripto({ arancel: ARANCEL_CUOTAS });
    const cuotas = (await admin.get(`/api/inscripciones/${inscripcion.id}/cuotas`)).body as { id: number }[];
    const pago = (await informar(session, { ...(await baseFields(inscripcion.id, 20_000)), cuotaId: cuotas[0]!.id }).expect(201)).body;
    await admin.post(`/api/pagos/${pago.id}/aprobar`).expect(200);

    t.clock.set('2026-04-11T12:00:00Z');
    await admin.post('/api/inscripciones/barrido').expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.cursadaHabilitada).toBe(false);

    await admin.put('/api/parametros/pago.toleranciaDias').send({ value: '5' }).expect(200);
    t.clock.set('2026-03-10T15:00:00Z');
  });

  it('un pago pendiente de validación impide que la reserva venza; si el envío del email falla, el pago igual se registra', async () => {
    const { inscripcion, session } = await inscripto();
    t.emails.failNext = true;
    const pago = (await informar(session, await baseFields(inscripcion.id)).expect(201)).body;
    expect(pago.estado).toBe('PENDIENTE');
    const errores = await t.db('TD_EMAILS').where({ dsEstado: 'ERROR' }).count({ total: '*' }).first();
    expect(Number((errores as { total: number }).total)).toBeGreaterThanOrEqual(1);

    t.clock.advanceDays(10);
    await admin.post('/api/inscripciones/barrido').expect(200);
    expect((await admin.get(`/api/inscripciones/${inscripcion.id}`)).body.estado).toBe('PENDIENTE_PAGO');
    t.clock.set('2026-03-10T15:00:00Z');
  });
});
