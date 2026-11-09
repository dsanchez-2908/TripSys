import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { IS_PUBLIC_KEY, readFlag } from './decorators.js';
import { InvalidTokenError, TokenService } from './token-service.js';
import { SESSION_COOKIE } from './session-cookie.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (readFlag(this.reflector, IS_PUBLIC_KEY, context)) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = extractToken(request);
    if (!token) throw new UnauthorizedException('Iniciá sesión para continuar');

    try {
      Object.assign(request, { userId: await this.tokens.verify(token) });
      return true;
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) throw error;
      throw new UnauthorizedException('La sesión no es válida o venció');
    }
  }
}

function extractToken(request: Request): string | undefined {
  const fromCookie = (request.cookies as Record<string, string> | undefined)?.[SESSION_COOKIE];
  if (fromCookie) return fromCookie;
  const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
  return scheme === 'Bearer' ? token : undefined;
}
