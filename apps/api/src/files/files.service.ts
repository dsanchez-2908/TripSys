import path from 'node:path';
import { BadRequestException, Injectable } from '@nestjs/common';
import { SettingsService } from '../settings/settings.service.js';
import { FileStore, type StoredFile } from './file-store.js';

const MIME_BY_EXTENSION: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

export type UploadedFile = { originalname: string; buffer: Buffer; size: number };

/** Valida (extensión y tamaño parametrizables) y guarda archivos subidos por el SPA. */
@Injectable()
export class FilesService {
  constructor(
    private readonly store: FileStore,
    private readonly settings: SettingsService,
  ) {}

  async save(category: string, file: UploadedFile | undefined, allowed?: readonly string[]): Promise<StoredFile> {
    if (!file) throw new BadRequestException('Falta el archivo');
    const extension = path.extname(file.originalname).toLowerCase().replace('.', '');
    const permitted = allowed ?? (await this.allowedExtensions());
    if (!permitted.includes(extension)) {
      throw new BadRequestException(`Formato no permitido. Se aceptan: ${permitted.join(', ')}`);
    }
    const maxMb = await this.settings.number('archivos.tamanoMaximoMB', 10);
    if (file.size > maxMb * 1024 * 1024) throw new BadRequestException(`El archivo supera el máximo de ${maxMb} MB`);
    return this.store.save(category, file.originalname, file.buffer);
  }

  read(key: string): Promise<Buffer> {
    return this.store.read(key);
  }

  remove(key: string): Promise<void> {
    return this.store.remove(key);
  }

  contentTypeOf(name: string): string {
    return MIME_BY_EXTENSION[path.extname(name).toLowerCase()] ?? 'application/octet-stream';
  }

  private async allowedExtensions(): Promise<string[]> {
    const configured = await this.settings.text('archivos.extensionesPermitidas', 'pdf,jpg,jpeg,png');
    return configured
      .split(',')
      .map((extension) => extension.trim().toLowerCase())
      .filter(Boolean);
  }
}
