import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_CUOTAS, GRATUITA, catalogIds, createEdicionAbierta, createProfesor, createPropuesta } from './support/fixtures.js';
import { type TestApp, createTestApp } from './support/test-app.js';

describe('propuestas educativas (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('los catálogos se leen sin permisos de admin y se editan solo como admin; las becas son porcentaje o monto', async () => {
    const alumno = await t.sessionFor('alumno');
    const medios = await alumno.get('/api/catalogos/medios-pago').expect(200);
    expect(medios.body.length).toBeGreaterThan(0);
    await alumno.post('/api/catalogos/duraciones').send({ nombre: 'Anual' }).expect(403);

    const admin = await t.sessionFor('admin');
    const created = await admin.post('/api/catalogos/duraciones').send({ nombre: `Anual ${Date.now()}` }).expect(201);
    await admin.patch(`/api/catalogos/duraciones/${created.body.id}`).send({ activo: false }).expect(200);
    const active = await admin.get('/api/catalogos/duraciones').expect(200);
    expect(active.body.some((item: { id: number }) => item.id === created.body.id)).toBe(false);

    await admin.post('/api/catalogos/becas').send({ nombre: 'Mixta', porcentaje: 10, monto: 500 }).expect(400);
    await admin.post('/api/catalogos/modalidades').send({ nombre: 'Otra' }).expect(400);
  });

  it('una propuesta simple no tiene componentes; la especialización tiene componentes y ofertas con cupo propio por edición', async () => {
    const admin = await t.sessionFor('admin');
    const simple = await createPropuesta(admin);
    const simpleDetail = await admin.get(`/api/propuestas/${simple.id}`).expect(200);
    expect(simpleDetail.body).toMatchObject({ cantidadComponentes: 0, modoInscripcion: 'CERRADA' });

    const espec = await createPropuesta(admin, { modoInscripcion: 'FLEXIBLE' });
    const componentes: number[] = [];
    for (const nombre of ['Aéreo', 'Hotelería', 'Turismo receptivo']) {
      const response = await admin.post(`/api/propuestas/${espec.id}/componentes`).send({ nombre }).expect(201);
      componentes.push(response.body.id);
    }
    expect((await admin.get(`/api/propuestas/${espec.id}`)).body.cantidadComponentes).toBe(3);

    const edicion = await createEdicionAbierta(admin, t, espec.id, { arancel: ARANCEL_CUOTAS, cupo: 20 });
    const oferta = await admin.post(`/api/ediciones/${edicion.id}/componentes`).send({ componenteId: componentes[0], cupoMaximo: 10 }).expect(201);
    expect(oferta.body).toMatchObject({ cupoMaximo: 10, disponibles: 10, ocupados: 0 });
    await admin.post(`/api/ediciones/${edicion.id}/componentes`).send({ componenteId: componentes[0], cupoMaximo: 10 }).expect(400);

    await admin.post(`/api/ediciones/${(await createEdicionAbierta(admin, t, simple.id)).id}/componentes`).send({ componenteId: componentes[0], cupoMaximo: 5 }).expect(400);
  });

  it('una edición no se abre sin arancel definido y respeta las transiciones de estado', async () => {
    const admin = await t.sessionFor('admin');
    const propuesta = await createPropuesta(admin);
    const { modalidadId } = await catalogIds(admin);
    const edicion = await admin
      .post('/api/ediciones')
      .send({ propuestaId: propuesta.id, nombre: 'Marzo-Junio 2026', inicio: '2026-03-16', fin: '2026-06-30', modalidadId, cupoMaximo: 25, inscripcionDesde: '2026-02-01', inscripcionHasta: '2026-03-10' })
      .expect(201);
    expect(edicion.body.estado).toBe('BORRADOR');

    await admin.put(`/api/ediciones/${edicion.body.id}/estado`).send({ estado: 'ABIERTA' }).expect(400);
    await admin.put(`/api/propuestas/${propuesta.id}/arancel`).send(GRATUITA).expect(200);
    await admin.put(`/api/ediciones/${edicion.body.id}/estado`).send({ estado: 'ABIERTA' }).expect(200);
    await admin.put(`/api/ediciones/${edicion.body.id}/estado`).send({ estado: 'FINALIZADA' }).expect(400);
    await admin.put(`/api/ediciones/${edicion.body.id}/estado`).send({ estado: 'CANCELADA' }).expect(200);
    await admin.patch(`/api/ediciones/${edicion.body.id}`).send({ cupoMaximo: 5 }).expect(400);
  });

  it('el arancel de la edición prevalece sobre el de la propuesta y se valida según su tipo', async () => {
    const admin = await t.sessionFor('admin');
    const propuesta = await createPropuesta(admin);
    await admin.put(`/api/propuestas/${propuesta.id}/arancel`).send({ tipo: 'UNICO', nombre: 'Único' }).expect(400);
    await admin.put(`/api/propuestas/${propuesta.id}/arancel`).send({ tipo: 'GRATUITA', nombre: 'Gratis', importeUnico: 5 }).expect(400);
    await admin.put(`/api/propuestas/${propuesta.id}/arancel`).send({ tipo: 'UNICO', nombre: 'Único', importeUnico: 90_000 }).expect(200);

    const edicion = await createEdicionAbierta(admin, t, propuesta.id);
    const inherited = await admin.get(`/api/ediciones/${edicion.id}/arancel`).expect(200);
    expect(inherited.body.propio).toBeNull();
    await admin.put(`/api/ediciones/${edicion.id}/arancel`).send({ tipo: 'UNICO', nombre: 'Especial', importeUnico: 70_000 }).expect(200);
    const overridden = await admin.get(`/api/ediciones/${edicion.id}/arancel`).expect(200);
    expect(overridden.body.vigente.importeUnico).toBe(70_000);
  });

  it('una edición puede tener varios docentes distribuidos por clase', async () => {
    const admin = await t.sessionFor('admin');
    const docenteA = await createProfesor(admin, 'Ana');
    const docenteB = await createProfesor(admin, 'Beto');
    const propuesta = await createPropuesta(admin);
    const edicion = await createEdicionAbierta(admin, t, propuesta.id);

    const clase = (profesorId: number, fecha: string) => ({ profesorId, fecha, horaInicio: '18:00', horaFin: '21:00' });
    const first = await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(docenteA.id, '2026-04-07')).expect(201);
    const second = await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(docenteB.id, '2026-04-14')).expect(201);
    expect([first.body.numero, second.body.numero]).toEqual([1, 2]);

    const clases = await admin.get(`/api/ediciones/${edicion.id}/clases`).expect(200);
    expect(new Set(clases.body.map((item: { profesorId: number }) => item.profesorId))).toEqual(new Set([docenteA.id, docenteB.id]));

    await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(docenteA.id, '2027-01-01')).expect(400);
    await admin.post(`/api/ediciones/${edicion.id}/clases`).send({ ...clase(docenteA.id, '2026-04-21'), horaFin: '17:00' }).expect(400);
    await admin.patch(`/api/clases/${second.body.id}`).send({ profesorId: docenteA.id }).expect(200);
    await admin.delete(`/api/clases/${second.body.id}`).expect(204);
  });
});
