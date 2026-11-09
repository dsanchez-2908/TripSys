import { type ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import type { Role } from '../users/roles.js';
import type { AuthenticatedRequest } from './authenticated-request.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const ANY_USER_KEY = 'anyUser';
export const ALLOW_PASSWORD_CHANGE_KEY = 'allowPasswordChange';

/** Exceptúa un endpoint de los guards globales (autenticación, usuario actual y roles). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Roles que pueden usar el endpoint. Todo endpoint no público debe declararlo (fail-closed). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Abierto a todo usuario autenticado, sin importar el rol (p. ej. `GET /me`). */
export const AnyUser = () => SetMetadata(ANY_USER_KEY, true);

/** Accesible aunque el usuario tenga pendiente el cambio de clave provisoria. */
export const AllowPasswordChange = () => SetMetadata(ALLOW_PASSWORD_CHANGE_KEY, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): CurrentUserData =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().currentUser,
);

export function readFlag(reflector: Reflector, key: string, context: ExecutionContext): boolean {
  return reflector.getAllAndOverride<boolean>(key, [context.getHandler(), context.getClass()]) === true;
}
