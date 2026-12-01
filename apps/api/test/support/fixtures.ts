import type { Session, TestApp } from './test-app.js';

let sequence = 0;
export const unique = (prefix: string): string => `${prefix}${Date.now().toString(36)}${(sequence += 1)}`;

export const PROVISIONAL = 'Provisoria-1!';

type Catalogs = { tipoId: number; modalidadId: number; duracionId: number };

export async function catalogIds(admin: Session): Promise<Catalogs> {
  const [tipos, modalidades, duraciones] = await Promise.all([
    admin.get('/api/catalogos/tipos-propuesta'),
    admin.get('/api/catalogos/modalidades'),
    admin.get('/api/catalogos/duraciones'),
  ]);
  return { tipoId: tipos.body[0].id, modalidadId: modalidades.body[0].id, duracionId: duraciones.body[0].id };
}

export async function createProfesor(admin: Session, name = 'Docente'): Promise<{ id: number; username: string }> {
  const username = unique('prof');
  const response = await admin
    .post('/api/profesores')
    .send({ username, provisionalPassword: PROVISIONAL, nombre: name, apellido: unique('Ap'), email: `${username}@escuelatip.test` })
    .expect(201);
  return { id: response.body.id, username };
}

export async function createPropuesta(
  admin: Session,
  overrides: Record<string, unknown> = {},
): Promise<{ id: number; codigo: string }> {
  const { tipoId, modalidadId, duracionId } = await catalogIds(admin);
  const codigo = unique('P');
  const response = await admin
    .post('/api/propuestas')
    .send({ codigo, nombre: `Propuesta ${codigo}`, tipoId, modalidadId, duracionId, ...overrides })
    .expect(201);
  return { id: response.body.id, codigo };
}

export async function createAlumno(admin: Session, name = 'Alumno'): Promise<{ id: number; username: string; dni: string }> {
  const username = unique('alu');
  const dni = String(10_000_000 + Math.floor(Math.random() * 80_000_000));
  const response = await admin
    .post('/api/alumnos')
    .send({ username, provisionalPassword: PROVISIONAL, nombre: name, apellido: unique('Ap'), dni, email: `${username}@escuelatip.test` })
    .expect(201);
  return { id: response.body.id, username, dni };
}

export const GRATUITA = { tipo: 'GRATUITA', nombre: 'Gratuita' };
export const ARANCEL_UNICO = { tipo: 'UNICO', nombre: 'Arancel único', importeUnico: 80_000 };
export const ARANCEL_CUOTAS = { tipo: 'CUOTAS', nombre: 'Cuotas', importeMatricula: 20_000, cantidadCuotas: 3, importeCuota: 50_000, diaVencimientoCuota: 10 };

/** Edición ABIERTA con ventana de inscripción vigente para el reloj falso (10/03/2026). */
export async function createEdicionAbierta(
  admin: Session,
  t: TestApp,
  propuestaId: number,
  options: { cupo?: number | null; arancel?: Record<string, unknown>; inicio?: string; fin?: string } = {},
): Promise<{ id: number }> {
  const { modalidadId } = await catalogIds(admin);
  await admin.put(`/api/propuestas/${propuestaId}/arancel`).send(options.arancel ?? GRATUITA).expect(200);
  const response = await admin
    .post('/api/ediciones')
    .send({
      propuestaId,
      nombre: unique('Edición '),
      inicio: options.inicio ?? '2026-04-06',
      fin: options.fin ?? '2026-06-26',
      modalidadId,
      cupoMaximo: options.cupo === undefined ? 2 : options.cupo,
      inscripcionDesde: '2026-02-01',
      inscripcionHasta: '2026-03-31',
    })
    .expect(201);
  await admin.put(`/api/ediciones/${response.body.id}/estado`).send({ estado: 'ABIERTA' }).expect(200);
  void t;
  return { id: response.body.id };
}
