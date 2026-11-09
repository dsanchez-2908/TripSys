import { BadRequestException, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { SettingsService } from '../settings/settings.service.js';
import type { CurrentUser } from '../users/current-user.js';
import { UsersRepository, type UserRecord } from '../users/users.repository.js';
import { PasswordHasher } from './password-hasher.js';
import { PasswordPolicyService } from './password-policy.service.js';
import { TokenService } from './token-service.js';

const GENERIC_LOGIN_ERROR = 'Usuario o clave incorrectos';

export type LoginResult = { token: string; user: CurrentUser };

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly policy: PasswordPolicyService,
    private readonly settings: SettingsService,
    private readonly clock: Clock,
  ) {}

  async login(username: string, password: string): Promise<LoginResult> {
    const credentials = await this.users.findCredentialsByUsername(username);
    if (!credentials || !credentials.active) {
      // Se hashea igual para no revelar por tiempo si el usuario existe.
      await this.hasher.hash(password);
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    const now = this.clock.now();
    if (credentials.lockedUntil && credentials.lockedUntil > now) {
      throw new HttpException(
        'El usuario está bloqueado temporalmente por intentos fallidos. Probá más tarde.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!(await this.hasher.verify(password, credentials.password))) {
      await this.registerFailure(credentials, now);
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR);
    }

    await this.users.registerLoginSuccess(credentials.id, now);
    return { token: await this.tokens.issue(credentials.id), user: toCurrentUser(credentials) };
  }

  /** Cambio de clave propio: exige la clave actual y la política vigente. */
  async changePassword(user: CurrentUser, currentPassword: string, newPassword: string): Promise<void> {
    const credentials = await this.users.findCredentialsByUsername(user.username);
    if (!credentials || !(await this.hasher.verify(currentPassword, credentials.password))) {
      throw new BadRequestException('La clave actual no es correcta');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('La clave nueva debe ser distinta de la actual');
    }
    await this.policy.assertValid(newPassword);
    await this.users.setPassword(user.id, await this.hasher.hash(newPassword), false);
  }

  private async registerFailure(user: UserRecord, now: Date): Promise<void> {
    const maxAttempts = await this.settings.number('clave.intentosMaximos', 5);
    if (maxAttempts > 0 && user.failedAttempts + 1 >= maxAttempts) {
      const lockMinutes = await this.settings.number('clave.minutosBloqueo', 15);
      await this.users.registerLoginFailure(user.id, new Date(now.getTime() + lockMinutes * 60_000));
      return;
    }
    await this.users.registerLoginFailure(user.id, null);
  }
}

function toCurrentUser(user: UserRecord): CurrentUser {
  return {
    id: user.id,
    username: user.username,
    nombre: user.nombre,
    apellido: user.apellido,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
    profesorId: user.profesorId,
    alumnoId: user.alumnoId,
  };
}
