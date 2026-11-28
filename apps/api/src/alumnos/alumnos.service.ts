import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { Transactions } from '../database/transactions.js';
import { FilesService, type UploadedFile } from '../files/files.service.js';
import type { CurrentUser } from '../users/current-user.js';
import { UsersService } from '../users/users.service.js';
import {
  type Alumno,
  type AlumnoFilter,
  type AlumnoPatch,
  type AlumnoPerfil,
  AlumnosRepository,
  type Novedad,
} from './alumnos.repository.js';

const PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png'];

export type CreateAlumnoInput = {
  username: string;
  nombre: string;
  apellido: string;
  dni: string;
  email: string | null;
  password: string;
  mustChangePassword: boolean;
};

export type PerfilInput = Omit<AlumnoPerfil, 'completadoAt'>;

@Injectable()
export class AlumnosService {
  constructor(
    private readonly repository: AlumnosRepository,
    private readonly users: UsersService,
    private readonly files: FilesService,
    private readonly transactions: Transactions,
    private readonly clock: Clock,
  ) {}

  list(filter: AlumnoFilter): Promise<Alumno[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Alumno> {
    const alumno = await this.repository.findById(id);
    if (!alumno) throw new NotFoundException('Alumno inexistente');
    return alumno;
  }

  /** El alumno de la sesión (o 404 si el usuario no es alumno). */
  async ownLegajo(user: CurrentUser): Promise<Alumno> {
    if (user.alumnoId === null) throw new NotFoundException('El usuario no tiene legajo de alumno');
    return this.get(user.alumnoId);
  }

  /** Alta de legajo + usuario. Sirve al alta parcial de Administración y al auto-registro. */
  async createWithAccount(input: CreateAlumnoInput): Promise<Alumno> {
    if (await this.repository.dniExists(input.dni)) {
      throw new ConflictException(`Ya existe un alumno con documento ${input.dni}`);
    }
    const id = await this.transactions.run(async () => {
      const userId = await this.users.createAccount({
        username: input.username,
        nombre: input.nombre,
        apellido: input.apellido,
        email: input.email,
        role: 'ALUMNO',
        password: input.password,
        mustChangePassword: input.mustChangePassword,
      });
      const alumnoId = await this.repository.create({
        userId,
        nombre: input.nombre,
        apellido: input.apellido,
        dni: input.dni,
        email: input.email,
      });
      return { alumnoId, userId };
    });
    if (input.mustChangePassword) await this.users.notifyProvisional(id.userId, input.password, 'ALTA');
    return this.get(id.alumnoId);
  }

  async update(id: number, patch: AlumnoPatch): Promise<Alumno> {
    const current = await this.get(id);
    if (patch.dni && patch.dni !== current.dni && (await this.repository.dniExists(patch.dni, id))) {
      throw new ConflictException(`Ya existe un alumno con documento ${patch.dni}`);
    }
    await this.transactions.run(async () => {
      await this.repository.update(id, patch);
      await this.users.updateIdentity(current.userId, {
        nombre: patch.nombre,
        apellido: patch.apellido,
        email: patch.email,
      });
    });
    return this.get(id);
  }

  async resetPassword(id: number, provisionalPassword: string): Promise<void> {
    const alumno = await this.get(id);
    await this.users.resetAnyPassword(alumno.userId, provisionalPassword);
  }

  async getPerfil(id: number): Promise<AlumnoPerfil> {
    await this.get(id);
    return (
      (await this.repository.getPerfil(id)) ?? {
        institucion: null,
        carrera: null,
        estadoAvance: null,
        estudiosPrevios: null,
        experienciaLaboral: null,
        intereses: null,
        otrosDatos: null,
        completadoAt: null,
      }
    );
  }

  /** Se completa una sola vez en el primer ingreso y se reutiliza en cada inscripción. */
  async savePerfil(id: number, perfil: PerfilInput): Promise<AlumnoPerfil> {
    await this.get(id);
    await this.transactions.run(async () => {
      await this.repository.savePerfil(id, perfil, this.clock.now());
      await this.repository.markPerfilCompleto(id, true);
    });
    return this.getPerfil(id);
  }

  listNovedades(id: number): Promise<Novedad[]> {
    return this.repository.listNovedades(id);
  }

  async addNovedad(id: number, user: CurrentUser, texto: string): Promise<Novedad[]> {
    await this.get(id);
    await this.repository.addNovedad(id, user.id, texto);
    return this.repository.listNovedades(id);
  }

  async uploadPhoto(id: number, file: UploadedFile | undefined): Promise<Alumno> {
    await this.get(id);
    const stored = await this.files.save('fotos', file, PHOTO_EXTENSIONS);
    const previous = await this.repository.photoKey(id);
    await this.repository.update(id, { foto: stored.key });
    if (previous) await this.files.remove(previous);
    return this.get(id);
  }

  async photo(id: number): Promise<{ content: Buffer; contentType: string } | null> {
    const key = await this.repository.photoKey(id);
    if (!key) return null;
    return { content: await this.files.read(key), contentType: this.files.contentTypeOf(key) };
  }
}
