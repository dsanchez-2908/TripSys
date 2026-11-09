import { Controller, Get } from '@nestjs/common';
import { AnyUser, CurrentUser } from '../auth/decorators.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  /** Cada rol recibe su propio tablero; el contenido depende del rol de la sesión. */
  @AnyUser()
  @Get()
  get(@CurrentUser() user: CurrentUserData): ReturnType<DashboardService['forUser']> {
    return this.dashboard.forUser(user);
  }
}
