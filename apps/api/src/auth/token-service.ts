import { Injectable } from '@nestjs/common';
import { SignJWT, jwtVerify } from 'jose';

export class InvalidTokenError extends Error {}

/** Emite y valida los tokens de sesión (JWT HS256). Único lugar que conoce `jose`. */
export abstract class TokenService {
  abstract issue(userId: number): Promise<string>;
  abstract verify(token: string): Promise<number>;
}

@Injectable()
export class JoseTokenService extends TokenService {
  private readonly key: Uint8Array;

  constructor(
    secret: string,
    private readonly expiresMinutes: number,
  ) {
    super();
    this.key = new TextEncoder().encode(secret);
  }

  issue(userId: number): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(String(userId))
      .setIssuer('tipsys')
      .setIssuedAt()
      .setExpirationTime(`${this.expiresMinutes}m`)
      .sign(this.key);
  }

  async verify(token: string): Promise<number> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: ['HS256'], issuer: 'tipsys' });
      const userId = Number(payload.sub);
      if (!Number.isInteger(userId)) throw new InvalidTokenError('Sujeto inválido');
      return userId;
    } catch (error) {
      if (error instanceof InvalidTokenError) throw error;
      throw new InvalidTokenError(error instanceof Error ? error.message : 'Token inválido');
    }
  }
}
