import { type CanActivate, type ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../users/roles.js';
import type { AuthenticatedRequest } from './authenticated-request.js';
import { ANY_USER_KEY, IS_PUBLIC_KEY, ROLES_KEY, readFlag } from './decorators.js';

/**
 * Corre después de `CurrentUserGuard`. Fail-closed: un endpoint que no es público ni `@AnyUser()`
 * y no declara `@Roles(...)` responde 403.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (readFlag(this.reflector, IS_PUBLIC_KEY, context) || readFlag(this.reflector, ANY_USER_KEY, context)) {
      return true;
    }

    const allowed = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!allowed || allowed.length === 0) throw new ForbiddenException('Endpoint sin roles declarados');

    const { currentUser } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!allowed.includes(currentUser.role)) throw new ForbiddenException('No tenés permisos para esta operación');
    return true;
  }
}
