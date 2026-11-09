import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PasswordHasher } from '../auth/password-hasher.js';
import { PasswordPolicyService } from '../auth/password-policy.service.js';
import { Transactions } from '../database/transactions.js';
import type { CurrentUser } from './current-user.js';
import { INTERNAL_ROLES, type Role } from './roles.js';
import { type UserPatch, type UserRecord, UsersRepository } from './users.repository.js';

export type NewAccount = {
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  /** Clave provisoria (alta asistida) o la elegida por el propio usuario (auto-registro). */
  password: string;
  mustChangePassword: boolean;
};

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    private readonly hasher: PasswordHasher,
    private readonly policy: PasswordPolicyService,
    private readonly transactions: Transactions,
  ) {}

  /** Alta de un usuario con la política de clave vigente. Lo usan profesores, alumnos y el auto-registro. */
  async createAccount(account: NewAccount): Promise<number> {
    if (await this.repository.usernameExists(account.username)) {
      throw new ConflictException(`El usuario "${account.username}" ya existe`);
    }
    await this.policy.assertValid(account.password);
    return this.repository.create({
      username: account.username,
      nombre: account.nombre,
      apellido: account.apellido,
      email: account.email,
      role: account.role,
      password: await this.hasher.hash(account.password),
      mustChangePassword: account.mustChangePassword,
    });
  }

  list(): Promise<UserRecord[]> {
    return this.repository.list(INTERNAL_ROLES);
  }

  async createInternal(input: {
    username: string;
    nombre: string;
    apellido: string;
    email: string | null;
    role: Role;
    provisionalPassword: string;
  }): Promise<UserRecord> {
    if (!isInternal(input.role)) throw new BadRequestException('Solo se dan de alta usuarios internos desde esta pantalla');
    const id = await this.createAccount({
      username: input.username,
      nombre: input.nombre,
      apellido: input.apellido,
      email: input.email,
      role: input.role,
      password: input.provisionalPassword,
      mustChangePassword: true,
    });
    return this.getInternal(id);
  }

  async updateInternal(actor: CurrentUser, id: number, patch: UserPatch): Promise<UserRecord> {
    await this.getInternal(id);
    if (patch.active === false && actor.id === id) {
      throw new BadRequestException('No podés desactivar tu propio usuario');
    }
    await this.repository.update(id, patch);
    return this.getInternal(id);
  }

  async resetPassword(id: number, provisionalPassword: string): Promise<void> {
    await this.getInternal(id);
    await this.policy.assertValid(provisionalPassword);
    await this.transactions.run(async () => {
      await this.repository.setPassword(id, await this.hasher.hash(provisionalPassword), true);
    });
  }

  /** Cambia la clave provisoria de cualquier usuario (lo usa Administración sobre alumnos y profesores). */
  async resetAnyPassword(id: number, provisionalPassword: string): Promise<void> {
    const user = await this.repository.findById(id);
    if (!user) throw new NotFoundException('Usuario inexistente');
    await this.policy.assertValid(provisionalPassword);
    await this.repository.setPassword(id, await this.hasher.hash(provisionalPassword), true);
  }

  async setActive(id: number, active: boolean): Promise<void> {
    await this.repository.update(id, { active });
  }

  async updateIdentity(id: number, patch: Pick<UserPatch, 'nombre' | 'apellido' | 'email'>): Promise<void> {
    await this.repository.update(id, patch);
  }

  /** Usuarios activos de los roles dados (destinatarios de avisos). */
  listActiveByRoles(roles: readonly Role[]): Promise<UserRecord[]> {
    return this.repository.list(roles).then((users) => users.filter((user) => user.active));
  }

  private async getInternal(id: number): Promise<UserRecord> {
    const user = await this.repository.findById(id);
    if (!user || !isInternal(user.role)) throw new NotFoundException('Usuario inexistente');
    return user;
  }
}

function isInternal(role: Role): boolean {
  return (INTERNAL_ROLES as readonly string[]).includes(role);
}
