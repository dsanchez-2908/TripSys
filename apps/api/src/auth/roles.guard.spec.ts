import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { ANY_USER_KEY, IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';
import { RolesGuard } from './roles.guard.js';
import type { Role } from '../users/roles.js';

function contextWith(metadata: Record<string, unknown>, role?: Role): ExecutionContext {
  const handler = () => undefined;
  const controller = class {};
  const context = {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({ getRequest: () => ({ currentUser: role ? { role } : undefined }) }),
  } as unknown as ExecutionContext;
  const reflector = new Reflector();
  reflector.getAllAndOverride = ((key: string) => metadata[key]) as unknown as Reflector['getAllAndOverride'];
  return Object.assign(context, { reflector });
}

function guardFor(context: ExecutionContext): RolesGuard {
  return new RolesGuard((context as unknown as { reflector: Reflector }).reflector);
}

describe('RolesGuard (fail-closed)', () => {
  it('rechaza un endpoint no público que no declara roles', () => {
    const context = contextWith({}, 'ADMINISTRADOR');
    expect(() => guardFor(context).canActivate(context)).toThrow(ForbiddenException);
  });

  it('deja pasar a un rol declarado y rechaza a otro', () => {
    const allowed = contextWith({ [ROLES_KEY]: ['PROFESOR'] }, 'PROFESOR');
    expect(guardFor(allowed).canActivate(allowed)).toBe(true);

    const denied = contextWith({ [ROLES_KEY]: ['PROFESOR'] }, 'ALUMNO');
    expect(() => guardFor(denied).canActivate(denied)).toThrow(ForbiddenException);
  });

  it('respeta @Public y @AnyUser', () => {
    const publicRoute = contextWith({ [IS_PUBLIC_KEY]: true });
    expect(guardFor(publicRoute).canActivate(publicRoute)).toBe(true);

    const anyUser = contextWith({ [ANY_USER_KEY]: true }, 'ALUMNO');
    expect(guardFor(anyUser).canActivate(anyUser)).toBe(true);
  });
});
