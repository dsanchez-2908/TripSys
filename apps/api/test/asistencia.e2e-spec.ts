import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ARANCEL_UNICO, createAlumno, createEdicionAbierta, createProfesor, createPropuesta } from './support/fixtures.js';
import { type Session, type TestApp, createTestApp } from './support/test-app.js';

describe('asistencia (e2e)', () => {
  let t: TestApp;
  let admin: Session;

  beforeAll(async () => {
    t = await createTestApp();
    admin = await t.sessionFor('admin');
  });
  afterAll(() => t.close());

  async function scenario(propuestaOverrides: Record<string, unknown> = {}) {
    const profesorA = await createProfesor(admin, 'Ana');
    const profesorB = await createProfesor(admin, 'Beto');
    const propuesta = await createPropuesta(admin, propuestaOverrides);
    const edicion = await createEdicionAbierta(admin, t, propuesta.id, { cupo: 10, inicio: '2026-03-02', fin: '2026-06-30' });
    const clase = (profesorId: number, fecha: string) => ({ profesorId, fecha, horaInicio: '18:00', horaFin: '20:00' });
    const claseA = (await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(profesorA.id, '2026-03-09')).expect(201)).body;
    const claseB = (await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(profesorB.id, '2026-03-10')).expect(201)).body;
    const claseFutura = (await admin.post(`/api/ediciones/${edicion.id}/clases`).send(clase(profesorA.id, '2026-03-20')).expect(201)).body;
    const alumnos = [await createAlumno(admin), await createAlumno(admin)];
    for (const alumno of alumnos) await admin.post('/api/inscripciones').send({ alumnoId: alumno.id, edicionId: edicion.id }).expect(201);
    return { profesorA, profesorB, edicion, claseA, claseB, claseFutura, alumnos };
  }

  const estados = async () => {
    const response = await admin.get('/api/catalogos/estados-asistencia').expect(200);
    const byName = (name: string) => response.body.find((estado: { nombre: string }) => estado.nombre === name).id as number;
    return { presente: byName('Presente'), ausente: byName('Ausente'), justificada: byName('Ausente con justificación'), tarde: byName('Tarde') };
  };

  it('el profesor toma asistencia de sus clases con una carga simple y las faltas llegan al legajo del alumno', async () => {
    const s = await scenario();
    const e = await estados();
    const profesor = await t.sessionFor(s.profesorA.username);

    const roster = (await profesor.get(`/api/clases/${s.claseA.id}/asistencia`).expect(200)).body;
    expect(roster.alumnos).toHaveLength(2);
    expect(roster.puedeTomarAsistencia).toBe(true);

    const [first, second] = roster.alumnos;
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({
        registros: [
          { inscripcionId: first.inscripcionId, estadoAsistenciaId: e.presente },
          { inscripcionId: second.inscripcionId, estadoAsistenciaId: e.ausente, observacion: 'Sin aviso' },
        ],
      })
      .expect(200);

    // Se puede corregir: el segundo registro reemplaza al anterior.
    const corrected = (
      await profesor
        .put(`/api/clases/${s.claseA.id}/asistencia`)
        .send({ registros: [{ inscripcionId: second.inscripcionId, estadoAsistenciaId: e.justificada }] })
        .expect(200)
    ).body;
    expect(corrected.alumnos.find((entry: { inscripcionId: number }) => entry.inscripcionId === second.inscripcionId).estadoAsistenciaId).toBe(e.justificada);

    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: second.inscripcionId, estadoAsistenciaId: e.ausente }] })
      .expect(200);

    const alumnoSession = await t.sessionFor(s.alumnos.find((alumno) => alumno.id === second.alumnoId)!.username);
    const legajo = (await alumnoSession.get('/api/mi-legajo/asistencias').expect(200)).body;
    expect(legajo.faltasTotales).toBe(1);
    expect(legajo.registros[0]).toMatchObject({ estado: 'Ausente', cuentaFalta: true });

    const adminView = (await admin.get(`/api/alumnos/${second.alumnoId}/asistencias`).expect(200)).body;
    expect(adminView.porEdicion[0].faltas).toBe(1);
  });

  it('un profesor solo accede a sus ediciones, clases y alumnos', async () => {
    const s = await scenario();
    const e = await estados();
    const profesorA = await t.sessionFor(s.profesorA.username);
    const profesorB = await t.sessionFor(s.profesorB.username);
    const otro = await t.sessionFor((await createProfesor(admin, 'Otro')).username);

    expect((await profesorA.get('/api/mis-ediciones').expect(200)).body.map((item: { edicionId: number }) => item.edicionId)).toEqual([s.edicion.id]);
    expect((await otro.get('/api/mis-ediciones').expect(200)).body).toEqual([]);

    await profesorA.get(`/api/clases/${s.claseB.id}/asistencia`).expect(404);
    expect((await profesorA.get(`/api/mis-ediciones/${s.edicion.id}/clases`).expect(200)).body.map((c: { claseId: number }) => c.claseId)).toEqual([s.claseA.id, s.claseFutura.id]);
    await otro.get(`/api/mis-ediciones/${s.edicion.id}/clases`).expect(404);
    await profesorB.get(`/api/clases/${s.claseA.id}/asistencia`).expect(404);
    await profesorB
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: 1, estadoAsistenciaId: e.presente }] })
      .expect(404);
    await otro.get(`/api/ediciones/${s.edicion.id}/asistencia`).expect(404);
    await profesorA.get(`/api/ediciones/${s.edicion.id}/asistencia`).expect(200);

    const alumno = await t.sessionFor('alumno');
    await alumno.get(`/api/clases/${s.claseA.id}/asistencia`).expect(403);
    await alumno.get('/api/mis-ediciones').expect(403);
  });

  it('no se toma asistencia de una clase futura ni de alumnos ajenos a la clase, y Supervisión solo lee', async () => {
    const s = await scenario();
    const e = await estados();
    const profesor = await t.sessionFor(s.profesorA.username);
    const roster = (await profesor.get(`/api/clases/${s.claseFutura.id}/asistencia`).expect(200)).body;
    expect(roster.puedeTomarAsistencia).toBe(false);
    await profesor
      .put(`/api/clases/${s.claseFutura.id}/asistencia`)
      .send({ registros: [{ inscripcionId: roster.alumnos[0].inscripcionId, estadoAsistenciaId: e.presente }] })
      .expect(400);
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: 999_999, estadoAsistenciaId: e.presente }] })
      .expect(400);

    const supervisor = await t.sessionFor('supervisor');
    await supervisor.get(`/api/clases/${s.claseA.id}/asistencia`).expect(200);
    await supervisor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: roster.alumnos[0].inscripcionId, estadoAsistenciaId: e.presente }] })
      .expect(403);
  });

  it('el resumen por edición calcula faltas y porcentaje; los alumnos sin cursada habilitada no figuran en la clase', async () => {
    const s = await scenario();
    const e = await estados();
    const profesor = await t.sessionFor(s.profesorA.username);
    const roster = (await profesor.get(`/api/clases/${s.claseA.id}/asistencia`)).body;
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({
        registros: [
          { inscripcionId: roster.alumnos[0].inscripcionId, estadoAsistenciaId: e.ausente },
          { inscripcionId: roster.alumnos[1].inscripcionId, estadoAsistenciaId: e.presente },
        ],
      })
      .expect(200);

    t.clock.set('2026-03-10T15:00:00Z');
    const resumen = (await profesor.get(`/api/ediciones/${s.edicion.id}/asistencia`).expect(200)).body;
    expect(resumen.clasesDictadas).toBe(2);
    const faltante = resumen.alumnos.find((alumno: { faltas: number }) => alumno.faltas === 1);
    expect(faltante.porcentajeAsistencia).toBe(50);

    const conArancel = await scenario();
    const pendiente = await createAlumno(admin);
    const edicionConArancel = await createEdicionAbierta(admin, t, (await createPropuesta(admin)).id, { arancel: ARANCEL_UNICO });
    await admin.post('/api/inscripciones').send({ alumnoId: pendiente.id, edicionId: edicionConArancel.id }).expect(201);
    expect(conArancel.alumnos).toHaveLength(2);
    const claseConArancel = (
      await admin
        .post(`/api/ediciones/${edicionConArancel.id}/clases`)
        .send({ profesorId: conArancel.profesorA.id, fecha: '2026-04-07', horaInicio: '10:00', horaFin: '12:00' })
        .expect(201)
    ).body;
    expect((await admin.get(`/api/clases/${claseConArancel.id}/asistencia`).expect(200)).body.alumnos).toEqual([]);
  });

  it('una propuesta que no requiere asistencia no permite registrarla', async () => {
    const s = await scenario({ requiereAsistencia: false });
    const e = await estados();
    const profesor = await t.sessionFor(s.profesorA.username);
    const roster = (await profesor.get(`/api/clases/${s.claseA.id}/asistencia`).expect(200)).body;
    expect(roster.puedeTomarAsistencia).toBe(false);
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: roster.alumnos[0].inscripcionId, estadoAsistenciaId: e.presente }] })
      .expect(400);
  });
});
