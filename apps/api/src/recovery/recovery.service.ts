import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Clock } from '../common/clock.js';
import type { Env } from '../config/env.schema.js';
import { EmailService } from '../notifications/email.js';
import { SettingsService } from '../settings/settings.service.js';
import { UsersService } from '../users/users.service.js';
import { buildAccessRequestEmail, buildRecoveryEmail } from './recovery-emails.js';
import { hashRecoveryToken, newRecoveryToken } from './recovery.domain.js';
import { type AccessRequest, type NewAccessRequest, RecoveryRepository } from './recovery.repository.js';

const MAX_MATCHES = 5;
const MIN_SECONDS_BETWEEN_REQUESTS = 60;
const DEFAULT_EXPIRY_MINUTES = 60;

@Injectable()
export class RecoveryService {
  constructor(
    private readonly repository: RecoveryRepository,
    private readonly users: UsersService,
    private readonly email: EmailService,
    private readonly settings: SettingsService,
    private readonly clock: Clock,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /**
   * Manda el enlace de recuperación a quien coincida con el usuario o email informado.
   * Nunca revela si existe: el llamador responde siempre lo mismo.
   */
  async request(identifier: string): Promise<void> {
    const now = this.clock.now();
    const minutes = await this.settings.number('clave.minutosVencimientoRecuperacion', DEFAULT_EXPIRY_MINUTES);
    const candidates = (await this.users.findByIdentifier(identifier.trim()))
      .filter((user) => user.active && user.email)
      .slice(0, MAX_MATCHES);

    for (const user of candidates) {
      const last = await this.repository.lastTokenAt(user.id);
      if (last && now.getTime() - last.getTime() < MIN_SECONDS_BETWEEN_REQUESTS * 1000) continue;
      const { token, hash } = newRecoveryToken();
      await this.repository.createToken(user.id, hash, new Date(now.getTime() + minutes * 60_000), now);
      await this.email.send(
        buildRecoveryEmail({
          to: user.email!,
          nombre: user.nombre,
          username: user.username,
          link: `${this.publicUrl()}/restablecer?token=${encodeURIComponent(token)}`,
          minutes,
        }),
      );
    }
  }

  /** Comprueba el enlace sin consumirlo; devuelve el usuario al que pertenece. */
  async validate(token: string): Promise<{ username: string }> {
    const { userId } = await this.resolve(token);
    const user = await this.users.get(userId);
    return { username: user.username };
  }

  async reset(token: string, newPassword: string): Promise<void> {
    const { userId } = await this.resolve(token);
    await this.users.setPasswordByRecovery(userId, newPassword);
    await this.repository.markUsed(userId, this.clock.now());
  }

  async requestAccess(input: NewAccessRequest): Promise<void> {
    await this.repository.createAccessRequest(input);
    const admins = (await this.users.listActiveByRoles(['ADMINISTRADOR'])).flatMap((admin) => (admin.email ? [admin.email] : []));
    await this.email.send(buildAccessRequestEmail({ ...input, to: admins, url: `${this.publicUrl()}/admin/solicitudes-acceso` }));
  }

  listAccessRequests(estado?: 'PENDIENTE' | 'ATENDIDA'): Promise<AccessRequest[]> {
    return this.repository.listAccessRequests(estado);
  }

  /** Marca el pedido como atendido; si se indica usuario y clave provisoria, además restablece esa clave (y avisa por mail). */
  async attendAccess(
    id: number,
    actorId: number,
    input: { usuarioId?: number; provisionalPassword?: string; observacion: string | null },
  ): Promise<AccessRequest> {
    const request = await this.repository.findAccessRequest(id);
    if (!request) throw new NotFoundException('Pedido inexistente');
    if (request.estado === 'ATENDIDA') throw new BadRequestException('El pedido ya fue atendido');
    if (input.provisionalPassword && input.usuarioId === undefined) {
      throw new BadRequestException('Indicá a qué usuario se le restablece la clave');
    }
    if (input.usuarioId !== undefined) {
      await this.users.get(input.usuarioId);
      if (input.provisionalPassword) await this.users.resetAnyPassword(input.usuarioId, input.provisionalPassword);
    }
    await this.repository.resolveAccessRequest(id, {
      atendidaPorId: actorId,
      usuarioObjetivoId: input.usuarioId ?? null,
      observacion: input.observacion,
      at: this.clock.now(),
    });
    return (await this.repository.findAccessRequest(id))!;
  }

  private async resolve(token: string): Promise<{ userId: number }> {
    const record = await this.repository.findToken(hashRecoveryToken(token));
    const invalid = new BadRequestException('El enlace no es válido o ya venció. Pedí uno nuevo.');
    if (!record || record.usedAt || record.expiresAt <= this.clock.now()) throw invalid;
    const user = await this.users.get(record.userId);
    if (!user.active) throw invalid;
    return { userId: record.userId };
  }

  private publicUrl(): string {
    return this.config.get('APP_PUBLIC_URL', { infer: true }).replace(/\/$/, '');
  }
}
