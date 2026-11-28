import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Clock } from '../common/clock.js';
import { UsersRepository } from '../users/users.repository.js';
import { isProvisionalExpired } from './provisional-password.js';
import type { AuthenticatedRequest } from './authenticated-request.js';
import { ALLOW_PASSWORD_CHANGE_KEY, IS_PUBLIC_KEY, readFlag } from './decorators.js';

export const PASSWORD_CHANGE_REQUIRED = 'CAMBIO_CLAVE_REQUERIDO';

/**
 * Corre después de `JwtAuthGuard`: carga el usuario vigente desde la BD (una baja o un cambio
 * de rol rige de inmediato) y, mientras la clave sea provisoria, solo deja pasar lo marcado
 * con `@AllowPasswordChange()`.
 */
@Injectable()
export class CurrentUserGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly users: UsersRepository,
    private readonly clock: Clock,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (readFlag(this.reflector, IS_PUBLIC_KEY, context)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = await this.users.findById(request.userId);
    if (!user || !user.active) throw new UnauthorizedException('La sesión no es válida o venció');
    if (isProvisionalExpired(user.mustChangePassword, user.provisionalDeadline, this.clock.now())) {
      await this.users.blockForExpiredPassword(user.id);
      throw new UnauthorizedException('La sesión no es válida o venció');
    }

    request.currentUser = {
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

    if (user.mustChangePassword && !readFlag(this.reflector, ALLOW_PASSWORD_CHANGE_KEY, context)) {
      throw new ForbiddenException({
        statusCode: 403,
        error: 'Forbidden',
        code: PASSWORD_CHANGE_REQUIRED,
        message: 'Tenés que cambiar la clave provisoria antes de continuar',
      });
    }
    return true;
  }
}
