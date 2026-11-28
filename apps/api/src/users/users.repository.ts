import type { PasswordHash } from '../auth/password-hasher.js';
import type { Role } from './roles.js';

export type UserRecord = {
  id: number;
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  /** Fecha límite para elegir la clave definitiva; `null` = sin plazo. */
  provisionalDeadline: Date | null;
  blockReason: string | null;
  failedAttempts: number;
  lockedUntil: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
  profesorId: number | null;
  alumnoId: number | null;
};

export type UserCredentials = UserRecord & { password: PasswordHash };

export type NewUser = {
  username: string;
  nombre: string;
  apellido: string;
  email: string | null;
  role: Role;
  password: PasswordHash;
  mustChangePassword: boolean;
  provisionalDeadline: Date | null;
};

export type UserPatch = Partial<{
  nombre: string;
  apellido: string;
  email: string | null;
  active: boolean;
}>;

export type UserFilter = { roles?: readonly Role[]; search?: string };

/** Puerto de persistencia de usuarios; el adaptador Knex vive en `knex-users.repository.ts`. */
export abstract class UsersRepository {
  abstract findById(id: number): Promise<UserRecord | null>;
  abstract findCredentialsByUsername(username: string): Promise<UserCredentials | null>;
  /** Usuarios cuyo nombre de usuario o email coincide exactamente (sin distinguir mayúsculas). */
  abstract findByIdentifier(identifier: string): Promise<UserRecord[]>;
  abstract usernameExists(username: string): Promise<boolean>;
  abstract list(filter?: UserFilter): Promise<UserRecord[]>;
  abstract create(user: NewUser): Promise<number>;
  abstract update(id: number, patch: UserPatch): Promise<void>;
  /** Fija la clave; si el usuario estaba bloqueado por plazo vencido, lo reactiva. */
  abstract setPassword(id: number, password: PasswordHash, mustChangePassword: boolean, deadline: Date | null): Promise<void>;
  abstract blockForExpiredPassword(id: number): Promise<void>;
  /** Bloquea a todos los usuarios con clave provisoria vencida; devuelve cuántos. */
  abstract blockAllExpired(now: Date): Promise<number>;
  abstract registerLoginFailure(id: number, lockedUntil: Date | null): Promise<void>;
  abstract registerLoginSuccess(id: number, at: Date): Promise<void>;
}
