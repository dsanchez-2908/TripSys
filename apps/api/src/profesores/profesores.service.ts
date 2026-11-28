import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Transactions } from '../database/transactions.js';
import { UsersService } from '../users/users.service.js';
import {
  type NewProfesor,
  type Profesor,
  type ProfesorFilter,
  type ProfesorPatch,
  ProfesoresRepository,
} from './profesores.repository.js';

export type CreateProfesorInput = Omit<NewProfesor, 'userId'> & {
  username: string;
  provisionalPassword: string;
};

@Injectable()
export class ProfesoresService {
  constructor(
    private readonly repository: ProfesoresRepository,
    private readonly users: UsersService,
    private readonly transactions: Transactions,
  ) {}

  list(filter: ProfesorFilter): Promise<Profesor[]> {
    return this.repository.list(filter);
  }

  async get(id: number): Promise<Profesor> {
    const profesor = await this.repository.findById(id);
    if (!profesor) throw new NotFoundException('Profesor inexistente');
    return profesor;
  }

  /** Alta del legajo + usuario de acceso (clave provisoria con plazo, cambio obligatorio) en una sola transacción; luego se avisa por mail. */
  async create(input: CreateProfesorInput): Promise<Profesor> {
    const { username, provisionalPassword, ...legajo } = input;
    if (legajo.dni) await this.assertDniFree(legajo.dni, 0);
    const id = await this.transactions.run(async () => {
      const userId = await this.users.createAccount({
        username,
        nombre: legajo.nombre,
        apellido: legajo.apellido,
        email: legajo.email,
        role: 'PROFESOR',
        password: provisionalPassword,
        mustChangePassword: true,
      });
      const profesorId = await this.repository.create({ ...legajo, userId });
      return { profesorId, userId };
    });
    await this.users.notifyProvisional(id.userId, provisionalPassword, 'ALTA');
    return this.get(id.profesorId);
  }

  async update(id: number, patch: ProfesorPatch): Promise<Profesor> {
    const current = await this.get(id);
    if (patch.dni && patch.dni !== current.dni) await this.assertDniFree(patch.dni, id);
    await this.transactions.run(async () => {
      await this.repository.update(id, patch);
      await this.users.updateIdentity(current.userId, {
        nombre: patch.nombre,
        apellido: patch.apellido,
        email: patch.email,
      });
      if (patch.activo !== undefined) await this.users.setActive(current.userId, patch.activo);
    });
    return this.get(id);
  }

  async resetPassword(id: number, provisionalPassword: string): Promise<void> {
    const profesor = await this.get(id);
    await this.users.resetAnyPassword(profesor.userId, provisionalPassword);
  }

  private async assertDniFree(dni: string, ownId: number): Promise<void> {
    const others = await this.repository.list({ search: dni });
    if (others.some((other) => other.dni === dni && other.id !== ownId)) {
      throw new ConflictException(`Ya existe un profesor con DNI ${dni}`);
    }
  }
}
