import type { Knex } from 'knex';
import { PasswordHasher } from '../src/auth/password-hasher.js';

const DAY = 86_400_000;
const iso = (offsetDays: number): string => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

type ClaseSeed = { offset: number; profesor: string; tema: string; componente?: string };

type PropuestaSeed = {
  codigo: string;
  nombre: string;
  descripcion: string;
  tipo: string;
  modalidad: string;
  duracion: string;
  modo: 'CERRADA' | 'FLEXIBLE';
  requisitos: string | null;
  componentes?: string[];
  arancel: { tipo: string; nombre: string; matricula?: number; unico?: number; cuotas?: number; importeCuota?: number };
  edicion: { nombre: string; inicioOffset: number; finOffset: number; cupo: number };
  clases: ClaseSeed[];
};

const PROPUESTAS: PropuestaSeed[] = [
  {
    codigo: 'CBAV',
    nombre: 'Curso Básico de Agente de Viajes',
    descripcion: 'Curso corto de 6 clases: operatoria básica de una agencia de viajes.',
    tipo: 'Curso',
    modalidad: 'Presencial',
    duracion: 'Corta',
    modo: 'CERRADA',
    requisitos: 'Secundario completo.',
    arancel: { tipo: 'UNICO', nombre: 'Arancel único', unico: 90_000 },
    edicion: { nombre: 'Edición intensiva', inicioOffset: 20, finOffset: 55, cupo: 30 },
    clases: [0, 1, 2, 3, 4, 5].map((index) => ({ offset: 20 + index * 7, profesor: index % 2 === 0 ? 'profesor' : 'profesor2', tema: `Clase ${index + 1}` })),
  },
  {
    codigo: 'ESPAV',
    nombre: 'Especialización en Agente de Viajes',
    descripcion: 'Trayectoria anual: el alumno se inscribe a la especialización y arma su recorrido con los cursos disponibles.',
    tipo: 'Especialización',
    modalidad: 'Mixta',
    duracion: 'Larga',
    modo: 'FLEXIBLE',
    requisitos: 'Haber aprobado el Curso Básico o acreditar experiencia en el rubro.',
    componentes: ['Aéreo y GDS', 'Hotelería', 'Turismo receptivo', 'Paquetes y operadores', 'Ventas y atención al cliente', 'Legislación turística', 'Marketing turístico', 'Destinos de Argentina'],
    arancel: { tipo: 'CUOTAS', nombre: 'Matrícula + 10 cuotas', matricula: 50_000, cuotas: 10, importeCuota: 60_000 },
    edicion: { nombre: 'Cohorte anual', inicioOffset: 25, finOffset: 330, cupo: 40 },
    clases: [
      { offset: 25, profesor: 'profesor', tema: 'Sistemas de reservas', componente: 'Aéreo y GDS' },
      { offset: 32, profesor: 'profesor2', tema: 'Hotelería: operación y tarifas', componente: 'Hotelería' },
      { offset: 39, profesor: 'profesor', tema: 'Turismo receptivo: producto', componente: 'Turismo receptivo' },
    ],
  },
  {
    codigo: 'CAMPUS',
    nombre: 'Campus TIP "Del aula al mundo profesional"',
    descripcion: 'Campus intensivo de 3 días con empresas del sector.',
    tipo: 'Campus',
    modalidad: 'Presencial',
    duracion: 'Campus',
    modo: 'CERRADA',
    requisitos: null,
    arancel: { tipo: 'GRATUITA', nombre: 'Gratuita' },
    edicion: { nombre: 'Campus de verano', inicioOffset: 40, finOffset: 42, cupo: 60 },
    clases: [0, 1, 2].map((index) => ({ offset: 40 + index, profesor: index === 1 ? 'profesor2' : 'profesor', tema: `Jornada ${index + 1}` })),
  },
  {
    codigo: 'TMKT',
    nombre: 'Taller de Marketing Turístico',
    descripcion: 'Taller de 2 días sobre promoción y redes para agencias.',
    tipo: 'Taller',
    modalidad: 'Virtual',
    duracion: 'Taller',
    modo: 'CERRADA',
    requisitos: null,
    arancel: { tipo: 'MATRICULA', nombre: 'Matrícula', matricula: 25_000 },
    edicion: { nombre: 'Taller de noviembre', inicioOffset: 15, finOffset: 16, cupo: 20 },
    clases: [0, 1].map((index) => ({ offset: 15 + index, profesor: 'profesor2', tema: `Módulo ${index + 1}` })),
  },
];

async function lookup(db: Knex, table: string, idColumn: string, nameColumn: string, name: string): Promise<number> {
  const row = await db(table).where(nameColumn, name).first(idColumn);
  if (!row) throw new Error(`Catálogo sin "${name}" en ${table}`);
  return row[idColumn];
}

async function ensureProfesor(db: Knex, username: string, nombre: string, apellido: string, hasher: PasswordHasher, password: string): Promise<number> {
  const existing = await db('TD_PROFESORES as p').join('TD_USUARIOS as u', 'u.cdUsuario', 'p.cdUsuario').where('u.dsUsuario', username).first('p.cdProfesor');
  if (existing) return existing.cdProfesor;
  const role = await db('TD_ROLES').where({ dsCodigo: 'PROFESOR' }).first('cdRol');
  const { hash, salt, iterations } = await hasher.hash(password);
  const [cdUsuario] = await db('TD_USUARIOS').insert({
    dsUsuario: username,
    dsNombre: nombre,
    dsApellido: apellido,
    dsEmail: `${username}@escuelatip.test`,
    cdRol: role.cdRol,
    dsClaveHash: hash,
    dsClaveSalt: salt,
    nuClaveIteraciones: iterations,
    snCambiaClave: 1,
  });
  const [id] = await db('TD_PROFESORES').insert({ cdUsuario, dsNombre: nombre, dsApellido: apellido, dsEmail: `${username}@escuelatip.test`, dsEspecialidad: 'Turismo' });
  return id;
}

/** Datos de ejemplo para probar: una propuesta de cada tipo con su edición abierta, cronograma, docentes y aranceles. Idempotente por código. */
export async function seedDemoData(db: Knex, hasher: PasswordHasher, provisionalPassword: string): Promise<void> {
  const profesores: Record<string, number> = {
    profesor: (await db('TD_PROFESORES as p').join('TD_USUARIOS as u', 'u.cdUsuario', 'p.cdUsuario').where('u.dsUsuario', 'profesor').first('p.cdProfesor'))?.cdProfesor,
    profesor2: await ensureProfesor(db, 'profesor2', 'Marta', 'Docente', hasher, provisionalPassword),
  };
  if (!profesores.profesor) throw new Error('Falta el usuario inicial "profesor"');

  for (const seed of PROPUESTAS) {
    if (await db('TD_PROPUESTAS').where({ dsCodigo: seed.codigo }).first('cdPropuesta')) continue;
    const modalidadId = await lookup(db, 'TD_MODALIDADES', 'cdModalidad', 'dsModalidad', seed.modalidad);
    const [propuestaId] = await db('TD_PROPUESTAS').insert({
      dsCodigo: seed.codigo,
      dsPropuesta: seed.nombre,
      dsDescripcion: seed.descripcion,
      cdTipoPropuesta: await lookup(db, 'TD_TIPOS_PROPUESTA', 'cdTipoPropuesta', 'dsTipoPropuesta', seed.tipo),
      cdModalidad: modalidadId,
      cdDuracion: await lookup(db, 'TD_DURACIONES', 'cdDuracion', 'dsDuracion', seed.duracion),
      dsModoInscripcion: seed.modo,
      dsRequisitos: seed.requisitos,
    });

    const componentes = new Map<string, number>();
    for (const [index, nombre] of (seed.componentes ?? []).entries()) {
      const [id] = await db('TD_COMPONENTES').insert({ cdPropuesta: propuestaId, dsComponente: nombre, nuOrden: index + 1 });
      componentes.set(nombre, id);
    }

    await db('TD_ARANCELES').insert({
      cdPropuesta: propuestaId,
      dsTipoArancel: seed.arancel.tipo,
      dsArancel: seed.arancel.nombre,
      nuImporteMatricula: seed.arancel.matricula ?? 0,
      nuImporteUnico: seed.arancel.unico ?? 0,
      nuCantidadCuotas: seed.arancel.cuotas ?? 0,
      nuImporteCuota: seed.arancel.importeCuota ?? 0,
      nuDiaVencimientoCuota: seed.arancel.cuotas ? 10 : null,
    });

    const [edicionId] = await db('TD_EDICIONES').insert({
      cdPropuesta: propuestaId,
      dsEdicion: seed.edicion.nombre,
      feInicio: iso(seed.edicion.inicioOffset),
      feFin: iso(seed.edicion.finOffset),
      cdModalidad: modalidadId,
      nuCupoMaximo: seed.edicion.cupo,
      feInscripcionDesde: iso(-7),
      feInscripcionHasta: iso(seed.edicion.inicioOffset - 1),
      dsEstado: 'ABIERTA',
    });

    const ofertas = new Map<string, number>();
    for (const [nombre, componenteId] of [...componentes.entries()].slice(0, 5)) {
      const [id] = await db('TD_EDICIONES_COMPONENTES').insert({ cdEdicion: edicionId, cdComponente: componenteId, nuCupoMaximo: 25 });
      ofertas.set(nombre, id);
    }

    for (const [index, clase] of seed.clases.entries()) {
      await db('TD_CLASES').insert({
        cdEdicion: edicionId,
        cdEdicionComponente: clase.componente ? (ofertas.get(clase.componente) ?? null) : null,
        cdProfesor: profesores[clase.profesor],
        nuClase: index + 1,
        feClase: iso(clase.offset),
        feHoraInicio: '18:30:00',
        feHoraFin: '21:30:00',
        dsTema: clase.tema,
        dsLugar: seed.modalidad === 'Virtual' ? 'Videollamada' : 'Sede Tip Travel School',
      });
    }
  }
}
