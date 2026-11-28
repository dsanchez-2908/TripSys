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

  it('el profesor toma asistencia una sola vez, completa; Administración y Supervisión la corrigen y las faltas llegan al legajo', async () => {
    const s = await scenario();
    const e = await estados();
    const profesor = await t.sessionFor(s.profesorA.username);

    const roster = (await profesor.get(`/api/clases/${s.claseA.id}/asistencia`).expect(200)).body;
    expect(roster.alumnos).toHaveLength(2);
    expect(roster).toMatchObject({ puedeTomarAsistencia: true, asistenciaCargada: false });

    const [first, second] = roster.alumnos;
    // La primera carga del profesor es definitiva: tiene que incluir a todos los alumnos.
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: first.inscripcionId, estadoAsistenciaId: e.presente }] })
      .expect(400);
    const saved = (
      await profesor
        .put(`/api/clases/${s.claseA.id}/asistencia`)
        .send({
          registros: [
            { inscripcionId: first.inscripcionId, estadoAsistenciaId: e.presente },
            { inscripcionId: second.inscripcionId, estadoAsistenciaId: e.ausente, observacion: 'Sin aviso' },
          ],
        })
        .expect(200)
    ).body;
    expect(saved).toMatchObject({ puedeTomarAsistencia: false, asistenciaCargada: true });

    // Cargada la asistencia, el profesor ya no puede modificarla ni la clase se le ofrece de nuevo.
    await profesor
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: [{ inscripcionId: second.inscripcionId, estadoAsistenciaId: e.justificada }, { inscripcionId: first.inscripcionId, estadoAsistenciaId: e.presente }] })
      .expect(409);
    const proximas = (await profesor.get('/api/mis-clases/proximas').expect(200)).body as { claseId: number }[];
    expect(proximas.some((clase) => clase.claseId === s.claseA.id)).toBe(false);
    expect(proximas.some((clase) => clase.claseId === s.claseFutura.id)).toBe(true);
    const deEdicion = (await profesor.get(`/api/mis-ediciones/${s.edicion.id}/clases`).expect(200)).body as { claseId: number; registrados: number }[];
    expect(deEdicion.find((clase) => clase.claseId === s.claseA.id)?.registrados).toBe(2);

    // Administración corrige una fila y Supervisión otra.
    const corrected = (
      await admin
        .put(`/api/clases/${s.claseA.id}/asistencia`)
        .send({ registros: [{ inscripcionId: second.inscripcionId, estadoAsistenciaId: e.justificada }] })
        .expect(200)
    ).body;
    expect(corrected.alumnos.find((entry: { inscripcionId: number }) => entry.inscripcionId === second.inscripcionId).estadoAsistenciaId).toBe(e.justificada);
    const supervisor = await t.sessionFor('supervisor');
    await supervisor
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

  it('Administración y Supervisión ven las fechas sin asistencia por profesor y el estado de cada clase de la edición', async () => {
    const s = await scenario();
    const e = await estados();
    const supervisor = await t.sessionFor('supervisor');
    await t.sessionFor(s.profesorA.username).then((profesor) => profesor.get('/api/mis-ediciones').expect(200));
    await (await t.sessionFor(s.profesorA.username)).get('/api/asistencia/pendientes').expect(403);

    // Hoy es 10/03: la clase del 09/03 ya venció sin asistencia; la del 10/03 es de hoy y la del 20/03 es futura.
    const antes = (await supervisor.get('/api/asistencia/pendientes').expect(200)).body as { totalClases: number; profesores: { profesorId: number; pendientes: number; clases: { claseId: number }[] }[] };
    const delProfesor = antes.profesores.find((item) => item.profesorId === s.profesorA.id)!;
    expect(delProfesor.pendientes).toBe(1);
    expect(delProfesor.clases[0]!.claseId).toBe(s.claseA.id);
    expect(antes.profesores.some((item) => item.profesorId === s.profesorB.id)).toBe(false);

    const estadosClases = (await supervisor.get(`/api/ediciones/${s.edicion.id}/clases-asistencia`).expect(200)).body as { clase: { claseId: number }; estado: string; esperados: number }[];
    expect(estadosClases.map((item) => [item.clase.claseId, item.estado])).toEqual([
      [s.claseA.id, 'PENDIENTE'],
      [s.claseB.id, 'HOY'],
      [s.claseFutura.id, 'FUTURA'],
    ]);
    expect(estadosClases[0]!.esperados).toBe(2);

    const roster = (await admin.get(`/api/clases/${s.claseA.id}/asistencia`)).body;
    await admin
      .put(`/api/clases/${s.claseA.id}/asistencia`)
      .send({ registros: roster.alumnos.map((alumno: { inscripcionId: number }) => ({ inscripcionId: alumno.inscripcionId, estadoAsistenciaId: e.presente })) })
      .expect(200);
    const despues = (await supervisor.get('/api/asistencia/pendientes').expect(200)).body as { profesores: { profesorId: number }[] };
    expect(despues.profesores.some((item) => item.profesorId === s.profesorA.id)).toBe(false);
    const cargada = (await supervisor.get(`/api/ediciones/${s.edicion.id}/clases-asistencia`)).body as { estado: string; registrados: number }[];
    expect(cargada[0]).toMatchObject({ estado: 'CARGADA', registrados: 2 });
  });

  it('una clase virtual lleva un link para el profesor y otro para los alumnos, cada rol ve solo el suyo', async () => {
    const s = await scenario();
    const link = { esVirtual: true, linkProfesor: 'https://meet.example.com/profe-123', linkAlumnos: 'https://meet.example.com/alumnos-456' };
    const base = { profesorId: s.profesorA.id, fecha: '2026-03-25', horaInicio: '18:00', horaFin: '20:00' };

    await admin.post(`/api/ediciones/${s.edicion.id}/clases`).send({ ...base, esVirtual: true }).expect(400);
    await admin.post(`/api/ediciones/${s.edicion.id}/clases`).send({ ...base, esVirtual: true, linkProfesor: 'https://meet.example.com/a', linkAlumnos: null }).expect(400);
    await admin.post(`/api/ediciones/${s.edicion.id}/clases`).send({ ...base, ...link, linkAlumnos: 'http://inseguro.example.com' }).expect(400);
    await admin.post(`/api/ediciones/${s.edicion.id}/clases`).send({ ...base, ...link, linkAlumnos: 'no es un link' }).expect(400);
    const clase = (await admin.post(`/api/ediciones/${s.edicion.id}/clases`).send({ ...base, ...link }).expect(201)).body;
    expect(clase).toMatchObject(link);

    const profesor = await t.sessionFor(s.profesorA.username);
    const delProfesor = (await profesor.get(`/api/clases/${clase.id}/asistencia`).expect(200)).body.clase;
    expect(delProfesor).toMatchObject(link);
    const proximas = (await profesor.get('/api/mis-clases/proximas').expect(200)).body as { claseId: number; linkProfesor: string | null }[];
    expect(proximas.find((item) => item.claseId === clase.id)?.linkProfesor).toBe(link.linkProfesor);

    // Un alumno inscripto (cursada habilitada) ve el link de alumnos, nunca el del profesor.
    const alumno = await t.sessionFor(s.alumnos[0]!.username);
    const mis = (await alumno.get('/api/autogestion/mis-clases').expect(200)).body as { id: number; esVirtual: boolean; linkAlumnos: string | null }[];
    const suya = mis.find((item) => item.id === clase.id)!;
    expect(suya).toMatchObject({ esVirtual: true, linkAlumnos: link.linkAlumnos });
    expect(JSON.stringify(mis)).not.toContain('profe-123');

    // Un alumno que no está inscripto no recibe ningún link.
    const ajeno = await t.sessionFor('alumno');
    expect(((await ajeno.get('/api/autogestion/mis-clases').expect(200)).body as { id: number }[]).some((item) => item.id === clase.id)).toBe(false);
    const detalle = JSON.stringify((await ajeno.get(`/api/autogestion/propuestas/${s.edicion.id}`).expect(200)).body);
    expect(detalle).not.toContain('meet.example.com');

    // Pasar a presencial borra los links.
    const presencial = (await admin.patch(`/api/clases/${clase.id}`).send({ esVirtual: false }).expect(200)).body;
    expect(presencial).toMatchObject({ esVirtual: false, linkProfesor: null, linkAlumnos: null });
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

  it('no se toma asistencia de una clase futura ni de alumnos ajenos a la clase', async () => {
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
    await (await t.sessionFor('contaduria')).put(`/api/clases/${s.claseA.id}/asistencia`).send({ registros: [{ inscripcionId: roster.alumnos[0].inscripcionId, estadoAsistenciaId: e.presente }] }).expect(403);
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
