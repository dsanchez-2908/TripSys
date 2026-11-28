import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { PasswordPolicy } from '../auth/password-policy.js';
import { type Setting, SettingsRepository } from './settings.repository.js';

export type SmtpSettings = {
  host: string;
  port: number;
  user: string;
  secure: boolean;
  from: string;
};

/** Parámetros del sistema (`TD_PARAMETROS`): nada de esto queda fijo en el código. */
@Injectable()
export class SettingsService {
  constructor(private readonly repository: SettingsRepository) {}

  list(): Promise<Setting[]> {
    return this.repository.list();
  }

  async update(key: string, value: string): Promise<Setting> {
    const setting = await this.repository.find(key);
    if (!setting) throw new NotFoundException(`No existe el parámetro ${key}`);
    const problem = validateValue(setting, value);
    if (problem) throw new BadRequestException(`${key}: ${problem}`);
    await this.repository.updateValue(key, value);
    return { ...setting, value };
  }

  async passwordPolicy(): Promise<PasswordPolicy> {
    return {
      minLength: await this.number('clave.longitudMinima', 10),
      requireUppercase: await this.boolean('clave.requiereMayuscula', true),
      requireNumber: await this.boolean('clave.requiereNumero', true),
      requireSpecial: await this.boolean('clave.requiereEspecial', true),
    };
  }

  async smtp(): Promise<SmtpSettings> {
    return {
      host: await this.text('smtp.host', ''),
      port: await this.number('smtp.puerto', 587),
      user: await this.text('smtp.usuario', ''),
      secure: await this.boolean('smtp.ssl', false),
      from: await this.text('smtp.remitente', 'no-responder@escuelatip.com.ar'),
    };
  }

  async text(key: string, fallback: string): Promise<string> {
    return (await this.repository.find(key))?.value ?? fallback;
  }

  async number(key: string, fallback: number): Promise<number> {
    const value = (await this.repository.find(key))?.value;
    const parsed = value === null || value === undefined || value === '' ? NaN : Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  async boolean(key: string, fallback: boolean): Promise<boolean> {
    const value = (await this.repository.find(key))?.value;
    return value === undefined || value === null || value === '' ? fallback : value === 'true';
  }
}

function validateValue(setting: Setting, value: string): string | undefined {
  const trimmed = value.trim();
  if (setting.key === 'pago.cbu' && trimmed !== '' && !/^\d{22}$/.test(trimmed)) {
    return 'el CBU tiene 22 dígitos, sin espacios ni guiones';
  }
  if (setting.key === 'pago.alias' && trimmed !== '' && !/^[A-Za-z0-9.-]{6,20}$/.test(trimmed)) {
    return 'el alias tiene entre 6 y 20 caracteres: letras, números, puntos o guiones';
  }
  if (setting.type === 'NUMERO' && (value.trim() === '' || !Number.isFinite(Number(value)) || Number(value) < 0)) {
    return 'debe ser un número mayor o igual a 0';
  }
  if (setting.type === 'BOOLEANO' && value !== 'true' && value !== 'false') {
    return 'debe ser true o false';
  }
  return undefined;
}
