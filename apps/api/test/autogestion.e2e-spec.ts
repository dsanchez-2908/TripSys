import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_UNICO, GRATUITA, PROVISIONAL, createAlumno, createEdicionAbierta, createProfesor, createPropuesta, unique } from './support/fixtures.js';
import { FINAL_PASSWORD, type Session, type TestApp, createTestApp } from './support/test-app.js';

describe('autogestión de alumnos: circuitos A y B y auto-registro (e2e)', () => {
  let t: TestApp;
  let admin: Session;
  let contaduria: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
    contaduria = await t.sessionFor('contaduria');
  });
  afterAll(() => t.close());

  const perfil = { institucion: 'UBA', carrera: 'Lic. en Turismo', estadoAvance: 'Cursando', estudiosPrevios: null, experienciaLaboral: 'Mostrador', intereses: 'Aéreo', otrosDatos: null };

  async function transferencia(): Promise<number> {
    const medios = (await admin.get('/api/catalogos/medios-pago')).body as { id: number; nombre: string }[];
    return medios.find((item) => item.nombre.startsWith('Transferencia'))!.id;
  }

  it('CIRCUITO A: alta parcial → clave provisoria → legajo → elige propuesta → informa pago → se valida → inscripción confirmada', async () => {
    const profesor = await createProfesor(admin);
    const propuesta = await createPropuesta(admin);
    const edicion = await createEdicionAbierta(admin, t, propuesta.id, { arancel: ARANCEL_UNICO, cupo: 10 });
    await admin.post(`/api/ediciones/${edicion.id}/clases`).send({ profesorId: profesor.id, fecha: '2026-04-07', horaInicio: '18:00', horaFin: '21:00' }).expect(201);

    // 2. Administración da el alta parcial: nombre, DNI y usuario con clave provisoria.
    const username = unique('circuitoA');
    const alta = (await admin.post('/api/alumnos').send({ username, provisionalPassword: PROVISIONAL, nombre: 'Clara', apellido: 'Circuito', dni: '38999111', email: `${username}@escuelatip.test` }).expect(201)).body;
    expect(alta.estado).toBe('INACTIVO');

    // 3. El alumno ingresa, cambia su clave y completa su legajo digital.
    const alumno = t.anonymous();
    const login = (await alumno.post('/api/auth/login').send({ username, password: PROVISIONAL }).expect(200)).body;
    expect(login.mustChangePassword).toBe(true);
    await alumno.get('/api/autogestion/propuestas').expect(403);
    await alumno.post('/api/auth/change-password').send({ currentPassword: PROVISIONAL, newPassword: FINAL_PASSWORD }).expect(204);

    const sinPerfil = await alumno.post('/api/autogestion/inscripciones').send({ edicionId: edicion.id });
    expect(sinPerfil.status).toBe(400);
    expect(sinPerfil.body.code).toBe('PERFIL_INCOMPLETO');

    await alumno.patch('/api/mi-legajo').send({ telefono: '1155550000', localidad: 'CABA', pais: 'Argentina' }).expect(200);
    await alumno.put('/api/mi-legajo/perfil').send(perfil).expect(200);

    // 4. Elige la propuesta/edición y registra su pago.
    const disponibles = (await alumno.get('/api/autogestion/propuestas').expect(200)).body as { edicionId: number; accion: string; arancel: { importeUnico: number } }[];
    const elegida = disponibles.find((item) => item.edicionId === edicion.id)!;
    expect(elegida).toMatchObject({ accion: 'INSCRIBIRME', arancel: { importeUnico: 80_000 } });

    const inscripcion = (await alumno.post('/api/autogestion/inscripciones').send({ edicionId: edicion.id }).expect(201)).body;
    expect(inscripcion).toMatchObject({ estado: 'PENDIENTE_PAGO', cursadaHabilitada: false });
    const medioId = await transferencia();
    const pago = (
      await alumno
        .post('/api/mis-pagos')
        .field('inscripcionId', inscripcion.id)
        .field('medioPagoId', medioId)
        .field('importe', 80_000)
        .field('fecha', '2026-03-10')
        .attach('comprobante', Buffer.from('%PDF-1'), 'transferencia.pdf')
        .expect(201)
    ).body;

    // 5. Administración/Contaduría valida el pago.  6. Con el pago validado se confirma la inscripción.
    await contaduria.post(`/api/pagos/${pago.id}/aprobar`).expect(200);
    const mia = (await alumno.get(`/api/mis-inscripciones/${inscripcion.id}`).expect(200)).body;
    expect(mia).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });
    expect(mia.cuotas[0].estado).toBe('PAGADA');
    expect((await admin.get(`/api/alumnos/${alta.id}`)).body.estado).toBe('ACTIVO');

    const clases = (await alumno.get('/api/autogestion/proximas-clases').expect(200)).body;
    expect(clases[0]).toMatchObject({ fecha: '2026-04-07', profesor: expect.any(String) });

    // La información termina integrada en el mismo legajo y trayectoria.
    const trayectoria = (await admin.get(`/api/alumnos/${alta.id}/trayectoria`)).body;
    expect(trayectoria.activas).toHaveLength(1);
    const pagos = (await admin.get(`/api/alumnos/${alta.id}/pagos`)).body;
    expect(pagos.pagos).toHaveLength(1);
    expect(pagos.cuotasPendientes).toEqual([]);
  });

  it('CIRCUITO B: un alumno activo se autogestiona, no vuelve a cargar sus datos y entra a lista de espera si no hay cupo', async () => {
    const llena = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: GRATUITA, cupo: 1 });
    const otra = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: GRATUITA, cupo: 5 });

    const sessionAlumno = await t.sessionFor('alumno');
    await sessionAlumno.put('/api/mi-legajo/perfil').send(perfil).expect(200);

    const ocupante = await createAlumno(admin);
    await admin.post('/api/inscripciones').send({ alumnoId: ocupante.id, edicionId: llena.id }).expect(201);

    const lista = (await sessionAlumno.get('/api/autogestion/propuestas').expect(200)).body as { edicionId: number; accion: string; cupo: string }[];
    expect(lista.find((item) => item.edicionId === llena.id)).toMatchObject({ accion: 'LISTA_ESPERA', cupo: 'SIN_CUPO' });
    expect(lista.find((item) => item.edicionId === otra.id)).toMatchObject({ accion: 'INSCRIBIRME', cupo: 'DISPONIBLE' });
    // El alumno nunca recibe cantidades de cupo ni de inscriptos.
    expect(JSON.stringify(lista)).not.toMatch(/cupoMaximo|disponibles|enEspera|ocupados/);

    const enEspera = (await sessionAlumno.post('/api/autogestion/inscripciones').send({ edicionId: llena.id }).expect(201)).body;
    expect(enEspera).toMatchObject({ estado: 'LISTA_ESPERA', ordenEspera: 1 });
    // Gratuita con cupo: se confirma sin pago y habilita la cursada.
    const confirmada = (await sessionAlumno.post('/api/autogestion/inscripciones').send({ edicionId: otra.id }).expect(201)).body;
    expect(confirmada).toMatchObject({ estado: 'CONFIRMADA', cursadaHabilitada: true });
    await sessionAlumno.post('/api/autogestion/inscripciones').send({ edicionId: otra.id }).expect(409);

    const mias = (await sessionAlumno.get('/api/mis-inscripciones').expect(200)).body as { estado: string }[];
    expect(mias.map((item) => item.estado)).toEqual(expect.arrayContaining(['LISTA_ESPERA', 'CONFIRMADA']));

    // Una inscripción de otro alumno no es visible desde este portal.
    const ajena = await createAlumno(admin);
    const inscripcionAjena = (await admin.post('/api/inscripciones').send({ alumnoId: ajena.id, edicionId: otra.id }).expect(201)).body;
    await sessionAlumno.get(`/api/mis-inscripciones/${inscripcionAjena.id}`).expect(404);
  });

  it('un alumno elige componentes de su inscripción flexible desde su portal', async () => {
    const propuesta = await createPropuesta(admin, { modoInscripcion: 'FLEXIBLE' });
    const componente = (await admin.post(`/api/propuestas/${propuesta.id}/componentes`).send({ nombre: 'Hotelería' }).expect(201)).body;
    const edicion = await createEdicionAbierta(admin, t, propuesta.id, { arancel: GRATUITA, cupo: 5 });
    const oferta = (await admin.post(`/api/ediciones/${edicion.id}/componentes`).send({ componenteId: componente.id, cupoMaximo: 3 }).expect(201)).body;

    const session = await t.sessionFor('alumno');
    const inscripcion = (await session.post('/api/autogestion/inscripciones').send({ edicionId: edicion.id }).expect(201)).body;
    const detalle = (await session.get(`/api/autogestion/propuestas/${edicion.id}`).expect(200)).body;
    expect(detalle.componentes[0]).toMatchObject({ componente: 'Hotelería', cupo: 'DISPONIBLE' });
    expect(JSON.stringify(detalle)).not.toMatch(/cupoMaximo|disponibles|enEspera|ocupados/);

    const elegido = (await session.post(`/api/mis-inscripciones/${inscripcion.id}/componentes`).send({ ofertaId: oferta.id }).expect(201)).body;
    expect(elegido[0].estado).toBe('CONFIRMADA');
    expect((await session.get(`/api/mis-inscripciones/${inscripcion.id}`)).body.componentes).toHaveLength(1);
  });

  it('AUTO-REGISTRO: crea usuario y legajo básico Inactivo, aplica la política de clave y no admite repetidos', async () => {
    const username = unique('nuevo');
    const body = { username, password: 'Segura-Clave9', nombre: 'Nico', apellido: 'Nuevo', dni: '41222333', email: `${username}@mail.test` };

    await t.anonymous().post('/api/auth/register').send({ ...body, password: 'debil' }).expect(400);
    const agent = t.anonymous();
    const registro = await agent.post('/api/auth/register').send(body).expect(201);
    expect(registro.body).toMatchObject({ role: 'ALUMNO', mustChangePassword: false });

    const legajo = (await agent.get('/api/mi-legajo').expect(200)).body;
    expect(legajo).toMatchObject({ estado: 'INACTIVO', perfilCompleto: false, dni: '41222333' });
    expect((await agent.get('/api/mis-inscripciones').expect(200)).body).toEqual([]);

    await t.anonymous().post('/api/auth/register').send({ ...body, username: unique('otro') }).expect(409);
    await t.anonymous().post('/api/auth/register').send({ ...body, dni: '41222334' }).expect(409);
    await agent.get('/api/usuarios').expect(403);
  });
});
