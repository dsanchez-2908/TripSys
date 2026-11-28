import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '../auth/password-hasher.js';
import { PasswordPolicyService } from '../auth/password-policy.service.js';
import { provisionalDeadline } from '../auth/provisional-password.js';
import { Clock } from '../common/clock.js';
import type { Env } from '../config/env.schema.js';
import { EmailService } from '../notifications/email.js';
import { SettingsService } from '../settings/settings.service.js';
import type { CurrentUser } from './current-user.js';
import { buildProvisionalPasswordEmail } from './user-emails.js';
import { INTERNAL_ROLES, type Role } from './roles.js';
import { type UserFilter, type UserPatch, type UserRecord, UsersRepository } from './users.repository.js';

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

const DEFAULT_PROVISIONAL_HOURS = 24;

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    private readonly hasher: PasswordHasher,
    private readonly policy: PasswordPolicyService,
    private readonly settings: SettingsService,
    private readonly email: EmailService,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Alta de un usuario con la política de clave vigente. Lo usan profesores, alumnos y el auto-registro.
   * Con clave provisoria queda con un plazo para elegir la definitiva; el aviso por mail lo manda
   * el llamador con `notifyProvisional`, una vez confirmada su transacción.
   */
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
      provisionalDeadline: account.mustChangePassword ? await this.newDeadline() : null,
    });
  }

  /** Mail con el usuario, la clave provisoria y el plazo. No rompe la operación si el usuario no tiene email o el envío falla. */
  async notifyProvisional(userId: number, password: string, reason: 'ALTA' | 'RESTABLECIMIENTO'): Promise<void> {
    const user = await this.repository.findById(userId);
    if (!user?.email) return;
    await this.email.send(
      buildProvisionalPasswordEmail({
        to: user.email,
        nombre: user.nombre,
        username: user.username,
        password,
        deadline: user.provisionalDeadline,
        loginUrl: `${this.config.get('APP_PUBLIC_URL', { infer: true }).replace(/\/$/, '')}/login`,
        reason,
      }),
    );
  }

  list(filter: UserFilter = {}): Promise<UserRecord[]> {
    return this.repository.list(filter);
  }

  async createInternal(input: {
    username: string;
    nombre: string;
    apellido: string;
    email: string;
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
    await this.notifyProvisional(id, input.provisionalPassword, 'ALTA');
    return this.get(id);
  }

  /** Internos: nombre, email y estado. Alumnos y profesores: solo el estado (sus datos se editan en su legajo). */
  async updateUser(actor: CurrentUser, id: number, patch: UserPatch): Promise<UserRecord> {
    const user = await this.get(id);
    if (patch.active === false && actor.id === id) {
      throw new BadRequestException('No podés desactivar tu propio usuario');
    }
    if (!isInternal(user.role) && (patch.nombre !== undefined || patch.apellido !== undefined || patch.email !== undefined)) {
      throw new BadRequestException('Los datos de un alumno o profesor se editan desde su legajo');
    }
    await this.repository.update(id, patch);
    return this.get(id);
  }

  /** Restablece la clave de cualquier usuario: queda provisoria, con plazo nuevo, y se le avisa por mail. */
  async resetAnyPassword(id: number, provisionalPassword: string): Promise<void> {
    await this.get(id);
    await this.policy.assertValid(provisionalPassword);
    await this.repository.setPassword(id, await this.hasher.hash(provisionalPassword), true, await this.newDeadline());
    await this.notifyProvisional(id, provisionalPassword, 'RESTABLECIMIENTO');
  }

  /** Clave elegida por el propio usuario mediante un enlace de recuperación. */
  async setPasswordByRecovery(userId: number, newPassword: string): Promise<void> {
    await this.policy.assertValid(newPassword);
    await this.repository.setPassword(userId, await this.hasher.hash(newPassword), false, null);
  }

  /** Bloquea a quienes no cambiaron su clave provisoria dentro del plazo. */
  blockExpired(): Promise<number> {
    return this.repository.blockAllExpired(this.clock.now());
  }

  async setActive(id: number, active: boolean): Promise<void> {
    await this.repository.update(id, { active });
  }

  async updateIdentity(id: number, patch: Pick<UserPatch, 'nombre' | 'apellido' | 'email'>): Promise<void> {
    await this.repository.update(id, patch);
  }

  /** Usuarios activos de los roles dados (destinatarios de avisos). */
  listActiveByRoles(roles: readonly Role[]): Promise<UserRecord[]> {
    return this.repository.list({ roles }).then((users) => users.filter((user) => user.active));
  }

  /** Usuarios cuyo nombre de usuario o email coincide exactamente. */
  findByIdentifier(identifier: string): Promise<UserRecord[]> {
    return this.repository.findByIdentifier(identifier);
  }

  async get(id: number): Promise<UserRecord> {
    const user = await this.repository.findById(id);
    if (!user) throw new NotFoundException('Usuario inexistente');
    return user;
  }

  private async newDeadline(): Promise<Date | null> {
    return provisionalDeadline(this.clock.now(), await this.settings.number('clave.horasPlazoProvisoria', DEFAULT_PROVISIONAL_HOURS));
  }
}

function isInternal(role: Role): boolean {
  return (INTERNAL_ROLES as readonly string[]).includes(role);
}
