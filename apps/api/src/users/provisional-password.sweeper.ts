import { Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { UsersService } from './users.service.js';

const SWEEP_INTERVAL_MS = 10 * 60_000;

/** Bloquea periódicamente a los usuarios que no cambiaron su clave provisoria dentro del plazo. */
@Injectable()
export class ProvisionalPasswordSweeper implements OnModuleInit, OnApplicationShutdown {
  private timer: NodeJS.Timeout | undefined;

  constructor(private readonly users: UsersService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.VITEST) return;
    this.timer = setInterval(() => void this.users.blockExpired().catch(() => undefined), SWEEP_INTERVAL_MS);
    this.timer.unref();
    void this.users.blockExpired().catch(() => undefined);
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }
}
