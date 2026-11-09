import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { Setting } from './settings.repository.js';
import { SettingsService } from './settings.service.js';

const updateSchema = z.object({ value: z.string().max(500) });

/** Parámetros editables por el Administrador (política de clave, tolerancia, SMTP, reservas, archivos). */
@Roles('ADMINISTRADOR')
@Controller('parametros')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  list(): Promise<Setting[]> {
    return this.settings.list();
  }

  @Put(':key')
  update(
    @Param('key') key: string,
    @Body(new ZodValidationPipe(updateSchema)) body: z.infer<typeof updateSchema>,
  ): Promise<Setting> {
    return this.settings.update(key, body.value);
  }
}
