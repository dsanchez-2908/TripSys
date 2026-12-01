import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { type TestApp, createTestApp } from './support/test-app.js';

describe('profesores y alumnos (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(() => t.close());

  it('el alta de un profesor crea también su usuario con clave provisoria', async () => {
    const admin = await t.sessionFor('admin');
    const created = await admin
      .post('/api/profesores')
      .send({
        username: 'laura.gomez',
        provisionalPassword: 'Provisoria-1!',
        nombre: 'Laura',
        apellido: 'Gómez',
        dni: '27123456',
        email: 'laura@escuelatip.test',
        especialidad: 'Aéreo y GDS',
      })
      .expect(201);
    expect(created.body).toMatchObject({ username: 'laura.gomez', activo: true, especialidad: 'Aéreo y GDS' });

    const login = await t.anonymous().post('/api/auth/login').send({ username: 'laura.gomez', password: 'Provisoria-1!' });
    expect(login.status).toBe(200);
    expect(login.body).toMatchObject({ role: 'PROFESOR', mustChangePassword: true });
    expect(login.body.profesorId).toBe(created.body.id);
  });

  it('rechaza un profesor con DNI repetido o clave débil', async () => {
    const admin = await t.sessionFor('admin');
    const base = { nombre: 'Otro', apellido: 'Profe', email: 'otro@escuelatip.test', dni: '27123456' };
    await admin.post('/api/profesores').send({ ...base, username: 'otro.profe', provisionalPassword: 'Provisoria-1!' }).expect(409);
    await admin.post('/api/profesores').send({ ...base, dni: '30999888', username: 'otro.profe', provisionalPassword: 'x' }).expect(400);
  });

  it('desactivar un profesor deshabilita su usuario', async () => {
    const admin = await t.sessionFor('admin');
    const profesores = await admin.get('/api/profesores?search=laura').expect(200);
    const id = profesores.body[0].id;
    await admin.patch(`/api/profesores/${id}`).send({ activo: false }).expect(200);
    await t.anonymous().post('/api/auth/login').send({ username: 'laura.gomez', password: 'Provisoria-1!' }).expect(401);
  });

  it('el alta parcial de un alumno crea legajo y usuario; queda Inactivo hasta inscribirse', async () => {
    const admin = await t.sessionFor('admin');
    const created = await admin
      .post('/api/alumnos')
      .send({ username: 'tomas.rios', provisionalPassword: 'Provisoria-1!', nombre: 'Tomás', apellido: 'Ríos', dni: '40111222', email: 'tomas@escuelatip.test' })
      .expect(201);
    expect(created.body).toMatchObject({ estado: 'INACTIVO', perfilCompleto: false, dni: '40111222' });
    expect(t.emails.last().to).toEqual(['tomas@escuelatip.test']);
    expect(t.emails.last().text).toContain('Provisoria-1!');

    await admin
      .post('/api/alumnos')
      .send({ username: 'tomas.rios3', provisionalPassword: 'Provisoria-1!', nombre: 'Tomás', apellido: 'Ríos', dni: '40111333' })
      .expect(400);
    await admin
      .post('/api/alumnos')
      .send({ username: 'tomas.rios2', provisionalPassword: 'Provisoria-1!', nombre: 'Tomás', apellido: 'Ríos', dni: '40111222', email: 'tomas2@escuelatip.test' })
      .expect(409);

    const listed = await admin.get('/api/alumnos?estado=INACTIVO&search=40111222').expect(200);
    expect(listed.body).toHaveLength(1);
  });

  it('el alumno completa su legajo y su perfil, pero no puede cambiar su documento', async () => {
    const alumno = await t.sessionFor('alumno');
    const updated = await alumno
      .patch('/api/mi-legajo')
      .send({ telefono: '+54 11 5555-0000', localidad: 'CABA', provincia: 'Buenos Aires', pais: 'Argentina', nacimiento: '1995-04-12' })
      .expect(200);
    expect(updated.body).toMatchObject({ telefono: '+54 11 5555-0000', nacimiento: '1995-04-12' });

    const unchanged = await alumno.patch('/api/mi-legajo').send({ dni: '99999999' }).expect(200);
    expect(unchanged.body.dni).toBe('30111222');

    const perfil = await alumno
      .put('/api/mi-legajo/perfil')
      .send({ institucion: 'UBA', carrera: 'Lic. en Turismo', estadoAvance: 'Cursando', estudiosPrevios: null, experienciaLaboral: null, intereses: 'Aéreo', otrosDatos: null })
      .expect(200);
    expect(perfil.body.completadoAt).not.toBeNull();
    const legajo = await alumno.get('/api/mi-legajo').expect(200);
    expect(legajo.body.perfilCompleto).toBe(true);
  });

  it('la foto del alumno es opcional y se sirve solo a quien corresponde', async () => {
    const alumno = await t.sessionFor('alumno');
    await alumno.get('/api/mi-legajo/foto').expect(404);
    await alumno
      .post('/api/mi-legajo/foto')
      .attach('file', Buffer.from('fake-png'), 'foto.png')
      .expect(201);
    const photo = await alumno.get('/api/mi-legajo/foto').expect(200);
    expect(photo.headers['content-type']).toContain('image/png');
    await alumno.post('/api/mi-legajo/foto').attach('file', Buffer.from('x'), 'foto.exe').expect(400);
  });

  it('las novedades las carga Administración y las ve Supervisión; el alumno no accede al legajo ajeno', async () => {
    const admin = await t.sessionFor('admin');
    const alumnos = await admin.get('/api/alumnos?search=40111222').expect(200);
    const id = alumnos.body[0].id;
    const novedades = await admin.post(`/api/alumnos/${id}/novedades`).send({ texto: 'Consultó por becas' }).expect(201);
    expect(novedades.body[0]).toMatchObject({ texto: 'Consultó por becas', autor: 'Ana Administradora' });

    const supervisor = await t.sessionFor('supervisor');
    await supervisor.get(`/api/alumnos/${id}/novedades`).expect(200);
    await supervisor.post(`/api/alumnos/${id}/novedades`).send({ texto: 'x' }).expect(403);

    const alumno = await t.sessionFor('alumno');
    await alumno.get(`/api/alumnos/${id}`).expect(403);
    await alumno.get('/api/alumnos').expect(403);
  });

  it('Administración y Supervisión exportan los alumnos a Excel con los mismos filtros del listado', async () => {
    const admin = await t.sessionFor('admin');
    const readSheet = async (session: Awaited<ReturnType<typeof t.sessionFor>>, query: string) => {
      const response = await session
        .get(`/api/alumnos/export${query}`)
        .buffer(true)
        .parse((res, callback) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => callback(null, Buffer.concat(chunks)));
        })
        .expect(200);
      expect(response.headers['content-type']).toContain('spreadsheetml.sheet');
      expect(response.headers['content-disposition']).toContain('alumnos.xlsx');
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(response.body as ArrayBuffer);
      const sheet = workbook.getWorksheet('Alumnos')!;
      return sheet.getSheetValues().slice(1) as unknown as string[][];
    };

    const filtered = await readSheet(admin, '?dni=40111222');
    expect(filtered[0]!.slice(1, 5)).toEqual(['Apellido', 'Nombre', 'DNI', 'Email']);
    expect(filtered).toHaveLength(2);
    expect(filtered[1]!.slice(1, 5)).toEqual(['Ríos', 'Tomás', '40111222', 'tomas@escuelatip.test']);

    const all = await readSheet(await t.sessionFor('supervisor'), '');
    expect(all.length).toBeGreaterThan(2);
    expect(await readSheet(admin, '?dni=00000000')).toHaveLength(1);

    await (await t.sessionFor('contaduria')).get('/api/alumnos/export').expect(403);
    await (await t.sessionFor('alumno')).get('/api/alumnos/export').expect(403);
    await t.anonymous().get('/api/alumnos/export').expect(401);
  });

  it('la búsqueda avanzada de alumnos y profesores combina filtros por propiedad', async () => {
    const admin = await t.sessionFor('admin');
    const supervisor = await t.sessionFor('supervisor');
    const dniDe = async (url: string) => ((await admin.get(url).expect(200)).body as { dni: string }[]).map((alumno) => alumno.dni);

    expect(await dniDe('/api/alumnos?nombre=Tom&apellido=R%C3%ADos&email=tomas%40escuelatip&perfilCompleto=false')).toEqual(['40111222']);
    expect(await dniDe('/api/alumnos?dni=4011&usuario=tomas.rios&estado=INACTIVO')).toEqual(['40111222']);
    expect(await dniDe('/api/alumnos?dni=40111222&perfilCompleto=true')).toEqual([]);
    expect(await dniDe('/api/alumnos?dni=40111222&altaDesde=2000-01-01&altaHasta=2100-01-01')).toEqual(['40111222']);
    expect(await dniDe('/api/alumnos?dni=40111222&altaHasta=2000-01-01')).toEqual([]);
    expect(await dniDe('/api/alumnos?dni=40111222&propuestaId=999999')).toEqual([]);
    await admin.get('/api/alumnos?altaDesde=ayer').expect(400);

    const profesores = async (url: string) => ((await supervisor.get(url).expect(200)).body as { username: string }[]).map((profesor) => profesor.username);
    expect(await profesores('/api/profesores?especialidad=GDS&nombre=Lau&activo=false')).toEqual(['laura.gomez']);
    expect(await profesores('/api/profesores?especialidad=GDS&activo=true')).toEqual([]);
    expect(await profesores('/api/profesores?usuario=laura&dni=27123456&email=laura@')).toEqual(['laura.gomez']);
    expect(await profesores('/api/profesores?edicionId=999999')).toEqual([]);
  });
});
