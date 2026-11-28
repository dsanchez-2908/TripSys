import { Injectable } from '@nestjs/common';
import { toIso } from '../common/db-dates.js';
import { KnexConnection } from '../database/transactions.js';
import {
  type NewProfesor,
  type Profesor,
  type ProfesorFilter,
  type ProfesorPatch,
  ProfesoresRepository,
} from './profesores.repository.js';

type Row = {
  cdProfesor: number;
  cdUsuario: number;
  dsUsuario: string;
  dsNombre: string;
  dsApellido: string;
  dsDni: string | null;
  dsEmail: string;
  dsTelefono: string | null;
  dsEspecialidad: string | null;
  snActivo: number;
  feAlta: string;
};

@Injectable()
export class KnexProfesoresRepository extends ProfesoresRepository {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async list(filter: ProfesorFilter): Promise<Profesor[]> {
    const db = this.connection.current();
    const query = this.baseQuery().orderBy('p.dsApellido').orderBy('p.dsNombre');
    if (filter.activo !== undefined) query.where('p.snActivo', filter.activo ? 1 : 0);
    const contains: Array<[string, string | undefined]> = [
      ['p.dsNombre', filter.nombre],
      ['p.dsApellido', filter.apellido],
      ['p.dsDni', filter.dni],
      ['p.dsEmail', filter.email],
      ['p.dsTelefono', filter.telefono],
      ['u.dsUsuario', filter.usuario],
      ['p.dsEspecialidad', filter.especialidad],
    ];
    for (const [column, value] of contains) if (value) query.where(column, 'like', `%${value}%`);
    if (filter.altaDesde) query.whereRaw('DATE(p.feAlta) >= ?', [filter.altaDesde]);
    if (filter.altaHasta) query.whereRaw('DATE(p.feAlta) <= ?', [filter.altaHasta]);
    if (filter.propuestaId || filter.edicionId) {
      query.whereExists((builder) => {
        builder
          .select(db.raw('1'))
          .from('TD_CLASES as cl')
          .join('TD_EDICIONES as ed', 'ed.cdEdicion', 'cl.cdEdicion')
          .whereRaw('cl.cdProfesor = p.cdProfesor');
        if (filter.propuestaId) builder.where('ed.cdPropuesta', filter.propuestaId);
        if (filter.edicionId) builder.where('ed.cdEdicion', filter.edicionId);
      });
    }
    if (filter.search) {
      const term = `%${filter.search}%`;
      query.where((builder) =>
        builder
          .where('p.dsNombre', 'like', term)
          .orWhere('p.dsApellido', 'like', term)
          .orWhere('p.dsDni', 'like', term)
          .orWhere('p.dsEmail', 'like', term)
          .orWhere('p.dsEspecialidad', 'like', term),
      );
    }
    return (await query).map(toProfesor);
  }

  async findById(id: number): Promise<Profesor | null> {
    const row = await this.baseQuery().where('p.cdProfesor', id).first();
    return row ? toProfesor(row) : null;
  }

  async create(profesor: NewProfesor): Promise<number> {
    const [id] = await this.connection.current()('TD_PROFESORES').insert({
      cdUsuario: profesor.userId,
      dsNombre: profesor.nombre,
      dsApellido: profesor.apellido,
      dsDni: profesor.dni,
      dsEmail: profesor.email,
      dsTelefono: profesor.telefono,
      dsEspecialidad: profesor.especialidad,
    });
    return id;
  }

  async update(id: number, patch: ProfesorPatch): Promise<void> {
    const changes: Record<string, unknown> = {};
    if (patch.nombre !== undefined) changes.dsNombre = patch.nombre;
    if (patch.apellido !== undefined) changes.dsApellido = patch.apellido;
    if (patch.dni !== undefined) changes.dsDni = patch.dni;
    if (patch.email !== undefined) changes.dsEmail = patch.email;
    if (patch.telefono !== undefined) changes.dsTelefono = patch.telefono;
    if (patch.especialidad !== undefined) changes.dsEspecialidad = patch.especialidad;
    if (patch.activo !== undefined) changes.snActivo = patch.activo ? 1 : 0;
    if (Object.keys(changes).length === 0) return;
    await this.connection.current()('TD_PROFESORES').where({ cdProfesor: id }).update(changes);
  }

  private baseQuery() {
    return this.connection
      .current()('TD_PROFESORES as p')
      .join('TD_USUARIOS as u', 'u.cdUsuario', 'p.cdUsuario')
      .select<Row[]>('p.*', 'u.dsUsuario');
  }
}

function toProfesor(row: Row): Profesor {
  return {
    id: row.cdProfesor,
    userId: row.cdUsuario,
    username: row.dsUsuario,
    nombre: row.dsNombre,
    apellido: row.dsApellido,
    dni: row.dsDni,
    email: row.dsEmail,
    telefono: row.dsTelefono,
    especialidad: row.dsEspecialidad,
    activo: row.snActivo === 1,
    createdAt: toIso(row.feAlta)!,
  };
}
