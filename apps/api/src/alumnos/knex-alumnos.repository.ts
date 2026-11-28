import { Injectable } from '@nestjs/common';
import { toDbDateTime, toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import {
  type Alumno,
  type AlumnoEstado,
  type AlumnoFilter,
  type AlumnoPatch,
  type AlumnoPerfil,
  AlumnosRepository,
  type NewAlumno,
  type Novedad,
} from './alumnos.repository.js';

type Row = {
  cdAlumno: number;
  cdUsuario: number;
  dsUsuario: string;
  dsNombre: string;
  dsApellido: string;
  dsDni: string;
  feNacimiento: string | null;
  dsNacionalidad: string | null;
  dsGenero: string | null;
  dsFoto: string | null;
  dsEmail: string | null;
  dsTelefono: string | null;
  dsDomicilio: string | null;
  dsLocalidad: string | null;
  dsProvincia: string | null;
  dsPais: string | null;
  snPerfilCompleto: number;
  feAlta: string;
  dsEstado: AlumnoEstado;
};

const PATCH_COLUMNS: Record<keyof AlumnoPatch, string> = {
  nombre: 'dsNombre',
  apellido: 'dsApellido',
  dni: 'dsDni',
  nacimiento: 'feNacimiento',
  nacionalidad: 'dsNacionalidad',
  genero: 'dsGenero',
  email: 'dsEmail',
  telefono: 'dsTelefono',
  domicilio: 'dsDomicilio',
  localidad: 'dsLocalidad',
  provincia: 'dsProvincia',
  pais: 'dsPais',
  foto: 'dsFoto',
};

@Injectable()
export class KnexAlumnosRepository extends AlumnosRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(filter: AlumnoFilter): Promise<Alumno[]> {
    const db = this.connection.current();
    const query = this.baseQuery().orderBy('a.dsApellido').orderBy('a.dsNombre');
    if (filter.estado) query.where('e.dsEstado', filter.estado);
    const contains: Array<[string, string | undefined]> = [
      ['a.dsNombre', filter.nombre],
      ['a.dsApellido', filter.apellido],
      ['a.dsDni', filter.dni],
      ['a.dsEmail', filter.email],
      ['u.dsUsuario', filter.usuario],
      ['a.dsTelefono', filter.telefono],
      ['a.dsLocalidad', filter.localidad],
      ['a.dsProvincia', filter.provincia],
      ['a.dsPais', filter.pais],
      ['a.dsNacionalidad', filter.nacionalidad],
    ];
    for (const [column, value] of contains) if (value) query.where(column, 'like', `%${value}%`);
    if (filter.genero) query.where('a.dsGenero', filter.genero);
    if (filter.perfilCompleto !== undefined) query.where('a.snPerfilCompleto', filter.perfilCompleto ? 1 : 0);
    if (filter.altaDesde) query.whereRaw('DATE(a.feAlta) >= ?', [filter.altaDesde]);
    if (filter.altaHasta) query.whereRaw('DATE(a.feAlta) <= ?', [filter.altaHasta]);
    if (filter.propuestaId || filter.edicionId) {
      query.whereExists((builder) => {
        builder
          .select(db.raw('1'))
          .from('TD_INSCRIPCIONES as i')
          .join('TD_EDICIONES as ed', 'ed.cdEdicion', 'i.cdEdicion')
          .whereRaw('i.cdAlumno = a.cdAlumno')
          .whereIn('i.dsEstado', ['PENDIENTE_PAGO', 'CONFIRMADA', 'LISTA_ESPERA', 'FINALIZADA', 'INCOMPLETA']);
        if (filter.propuestaId) builder.where('ed.cdPropuesta', filter.propuestaId);
        if (filter.edicionId) builder.where('ed.cdEdicion', filter.edicionId);
      });
    }
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('a.dsNombre', 'like', term)
          .orWhere('a.dsApellido', 'like', term)
          .orWhere('a.dsDni', 'like', term)
          .orWhere('a.dsEmail', 'like', term)
          .orWhere('u.dsUsuario', 'like', term),
      );
    }
    return (await query).map(toAlumno);
  }

  async findById(id: number): Promise<Alumno | null> {
    const row = await this.baseQuery().where('a.cdAlumno', id).first();
    return row ? toAlumno(row) : null;
  }

  async findByUserId(userId: number): Promise<Alumno | null> {
    const row = await this.baseQuery().where('a.cdUsuario', userId).first();
    return row ? toAlumno(row) : null;
  }

  async dniExists(dni: string, exceptId?: number): Promise<boolean> {
    const query = this.connection.current()('TD_ALUMNOS').where({ dsDni: dni });
    if (exceptId !== undefined) query.whereNot({ cdAlumno: exceptId });
    return (await query.first('cdAlumno')) !== undefined;
  }

  async create(alumno: NewAlumno): Promise<number> {
    const [id] = await this.connection.current()('TD_ALUMNOS').insert({
      cdUsuario: alumno.userId,
      dsNombre: alumno.nombre,
      dsApellido: alumno.apellido,
      dsDni: alumno.dni,
      dsEmail: alumno.email,
    });
    return id;
  }

  async update(id: number, patch: AlumnoPatch): Promise<void> {
    const changes: Record<string, unknown> = {};
    for (const [field, column] of Object.entries(PATCH_COLUMNS)) {
      const value = patch[field as keyof AlumnoPatch];
      if (value !== undefined) changes[column] = value;
    }
    if (Object.keys(changes).length === 0) return;
    await this.connection.current()('TD_ALUMNOS').where({ cdAlumno: id }).update(changes);
  }

  async photoKey(id: number): Promise<string | null> {
    const row = await this.connection.current()('TD_ALUMNOS').where({ cdAlumno: id }).first('dsFoto');
    return row?.dsFoto ?? null;
  }

  async getPerfil(id: number): Promise<AlumnoPerfil | null> {
    const row = await this.connection.current()('TD_ALUMNOS_PERFIL').where({ cdAlumno: id }).first();
    if (!row) return null;
    return {
      institucion: row.dsInstitucion,
      carrera: row.dsCarrera,
      estadoAvance: row.dsEstadoAvance,
      estudiosPrevios: row.dsEstudiosPrevios,
      experienciaLaboral: row.dsExperienciaLaboral,
      intereses: row.dsIntereses,
      otrosDatos: row.dsOtrosDatos,
      completadoAt: toIso(row.feCompletado),
    };
  }

  async savePerfil(id: number, perfil: Omit<AlumnoPerfil, 'completadoAt'>, completedAt: Date): Promise<void> {
    const values = {
      dsInstitucion: perfil.institucion,
      dsCarrera: perfil.carrera,
      dsEstadoAvance: perfil.estadoAvance,
      dsEstudiosPrevios: perfil.estudiosPrevios,
      dsExperienciaLaboral: perfil.experienciaLaboral,
      dsIntereses: perfil.intereses,
      dsOtrosDatos: perfil.otrosDatos,
      feCompletado: toDbDateTime(completedAt),
    };
    await this.connection
      .current()('TD_ALUMNOS_PERFIL')
      .insert({ cdAlumno: id, ...values })
      .onConflict('cdAlumno')
      .merge(values);
  }

  async markPerfilCompleto(id: number, completo: boolean): Promise<void> {
    await this.connection.current()('TD_ALUMNOS').where({ cdAlumno: id }).update({ snPerfilCompleto: completo ? 1 : 0 });
  }

  async listNovedades(id: number): Promise<Novedad[]> {
    const rows = await this.connection
      .current()('TD_ALUMNOS_NOVEDADES as n')
      .join('TD_USUARIOS as u', 'u.cdUsuario', 'n.cdUsuario')
      .where('n.cdAlumno', id)
      .orderBy('n.cdNovedad', 'desc')
      .select('n.*', 'u.dsNombre', 'u.dsApellido');
    return rows.map((row) => ({
      id: row.cdNovedad,
      alumnoId: row.cdAlumno,
      userId: row.cdUsuario,
      autor: `${row.dsNombre} ${row.dsApellido}`,
      texto: row.dsNovedad,
      createdAt: toIso(row.feNovedad)!,
    }));
  }

  async addNovedad(id: number, userId: number, texto: string): Promise<void> {
    await this.connection.current()('TD_ALUMNOS_NOVEDADES').insert({ cdAlumno: id, cdUsuario: userId, dsNovedad: texto });
  }

  private baseQuery() {
    return this.connection
      .current()('TD_ALUMNOS as a')
      .join('TD_USUARIOS as u', 'u.cdUsuario', 'a.cdUsuario')
      .join('VW_ALUMNOS_ESTADO as e', 'e.cdAlumno', 'a.cdAlumno')
      .select<Row[]>('a.*', 'u.dsUsuario', 'e.dsEstado');
  }
}

function toAlumno(row: Row): Alumno {
  return {
    id: row.cdAlumno,
    userId: row.cdUsuario,
    username: row.dsUsuario,
    nombre: row.dsNombre,
    apellido: row.dsApellido,
    dni: row.dsDni,
    nacimiento: row.feNacimiento,
    nacionalidad: row.dsNacionalidad,
    genero: row.dsGenero,
    tieneFoto: row.dsFoto !== null,
    email: row.dsEmail,
    telefono: row.dsTelefono,
    domicilio: row.dsDomicilio,
    localidad: row.dsLocalidad,
    provincia: row.dsProvincia,
    pais: row.dsPais,
    perfilCompleto: row.snPerfilCompleto === 1,
    estado: row.dsEstado,
    createdAt: toIso(row.feAlta)!,
  };
}
