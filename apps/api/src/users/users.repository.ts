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
};

export type UserPatch = Partial<{
  nombre: string;
  apellido: string;
  email: string | null;
  active: boolean;
}>;

/** Puerto de persistencia de usuarios; el adaptador Knex vive en `knex-users.repository.ts`. */
export abstract class UsersRepository {
  abstract findById(id: number): Promise<UserRecord | null>;
  abstract findCredentialsByUsername(username: string): Promise<UserCredentials | null>;
  abstract usernameExists(username: string): Promise<boolean>;
  abstract list(roles?: readonly Role[]): Promise<UserRecord[]>;
  abstract create(user: NewUser): Promise<number>;
  abstract update(id: number, patch: UserPatch): Promise<void>;
  abstract setPassword(id: number, password: PasswordHash, mustChangePassword: boolean): Promise<void>;
  abstract registerLoginFailure(id: number, lockedUntil: Date | null): Promise<void>;
  abstract registerLoginSuccess(id: number, at: Date): Promise<void>;
}
