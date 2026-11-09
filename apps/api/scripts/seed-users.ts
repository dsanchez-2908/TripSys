import type { Knex } from 'knex';
import { PasswordHasher } from '../src/auth/password-hasher.js';

type InitialUser = {
  usuario: string;
  rol: string;
  nombre: string;
  apellido: string;
  email: string;
};

const INITIAL_USERS: InitialUser[] = [
  { usuario: 'admin', rol: 'ADMINISTRADOR', nombre: 'Ana', apellido: 'Administradora', email: 'admin@escuelatip.test' },
  { usuario: 'supervisor', rol: 'SUPERVISOR', nombre: 'Sergio', apellido: 'Supervisor', email: 'supervisor@escuelatip.test' },
  { usuario: 'contaduria', rol: 'CONTADURIA', nombre: 'Carla', apellido: 'Contaduría', email: 'contaduria@escuelatip.test' },
  { usuario: 'profesor', rol: 'PROFESOR', nombre: 'Pablo', apellido: 'Profesor', email: 'profesor@escuelatip.test' },
  { usuario: 'alumno', rol: 'ALUMNO', nombre: 'Alma', apellido: 'Alumna', email: 'alumno@escuelatip.test' },
];

/**
 * Crea un usuario por rol (idempotente por nombre de usuario). Todos nacen con clave provisoria
 * y cambio obligatorio en el primer ingreso. El profesor y el alumno traen además su legajo.
 */
export async function seedInitialUsers(
  db: Knex,
  provisionalPassword: string,
  hasher: PasswordHasher,
): Promise<void> {
  for (const user of INITIAL_USERS) {
    const existing = await db('TD_USUARIOS').where({ dsUsuario: user.usuario }).first('cdUsuario');
    if (existing) continue;

    const role = await db('TD_ROLES').where({ dsCodigo: user.rol }).first('cdRol');
    const { hash, salt, iterations } = await hasher.hash(provisionalPassword);
    const [cdUsuario] = await db('TD_USUARIOS').insert({
      dsUsuario: user.usuario,
      dsNombre: user.nombre,
      dsApellido: user.apellido,
      dsEmail: user.email,
      cdRol: role.cdRol,
      dsClaveHash: hash,
      dsClaveSalt: salt,
      nuClaveIteraciones: iterations,
      snCambiaClave: 1,
    });

    if (user.rol === 'PROFESOR') {
      await db('TD_PROFESORES').insert({
        cdUsuario,
        dsNombre: user.nombre,
        dsApellido: user.apellido,
        dsDni: '20111222',
        dsEmail: user.email,
        dsEspecialidad: 'Turismo y agencias de viajes',
      });
    }
    if (user.rol === 'ALUMNO') {
      await db('TD_ALUMNOS').insert({
        cdUsuario,
        dsNombre: user.nombre,
        dsApellido: user.apellido,
        dsDni: '30111222',
        dsEmail: user.email,
      });
    }
  }
}
