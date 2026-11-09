import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.schema.js';

export type StoredFile = { key: string; originalName: string; size: number };

/**
 * Almacén de archivos (comprobantes, fotos) detrás de un puerto: en producción es disco fuera
 * del webroot; en tests, memoria. La clave devuelta es lo único que se guarda en la BD.
 */
export abstract class FileStore {
  abstract save(category: string, originalName: string, content: Buffer): Promise<StoredFile>;
  abstract read(key: string): Promise<Buffer>;
  abstract remove(key: string): Promise<void>;
}

@Injectable()
export class DiskFileStore extends FileStore {
  private readonly root: string;

  constructor(config: ConfigService<Env, true>) {
    super();
    this.root = path.resolve(config.get('UPLOADS_PATH', { infer: true }));
  }

  async save(category: string, originalName: string, content: Buffer): Promise<StoredFile> {
    const extension = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '');
    const key = `${category}/${randomUUID()}${extension}`;
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, content);
    return { key, originalName, size: content.length };
  }

  read(key: string): Promise<Buffer> {
    return readFile(this.resolve(key));
  }

  async remove(key: string): Promise<void> {
    await rm(this.resolve(key), { force: true });
  }

  /** Evita que una clave manipulada salga de la carpeta de archivos. */
  private resolve(key: string): string {
    const target = path.resolve(this.root, key);
    if (!target.startsWith(this.root + path.sep)) throw new Error('Ruta de archivo inválida');
    return target;
  }
}

@Injectable()
export class InMemoryFileStore extends FileStore {
  readonly files = new Map<string, Buffer>();

  async save(category: string, originalName: string, content: Buffer): Promise<StoredFile> {
    const key = `${category}/${randomUUID()}${path.extname(originalName).toLowerCase()}`;
    this.files.set(key, content);
    return { key, originalName, size: content.length };
  }

  async read(key: string): Promise<Buffer> {
    const content = this.files.get(key);
    if (!content) throw new Error('Archivo inexistente');
    return content;
  }

  async remove(key: string): Promise<void> {
    this.files.delete(key);
  }
}
