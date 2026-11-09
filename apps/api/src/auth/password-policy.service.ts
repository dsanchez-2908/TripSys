import { BadRequestException, Injectable } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service.js';
import { passwordViolations } from './password-policy.js';

/** Aplica la política de clave parametrizada: única puerta para alta, cambio y auto-registro. */
@Injectable()
export class PasswordPolicyService {
  constructor(private readonly settings: SettingsService) {}

  async assertValid(password: string): Promise<void> {
    const violations = passwordViolations(await this.settings.passwordPolicy(), password);
    if (violations.length > 0) {
      throw new BadRequestException({ statusCode: 400, error: 'Bad Request', message: violations });
    }
  }
}
