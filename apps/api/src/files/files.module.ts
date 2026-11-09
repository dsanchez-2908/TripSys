import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { DiskFileStore, FileStore } from './file-store.js';
import { FilesService } from './files.service.js';

@Module({
  imports: [SettingsModule],
  providers: [{ provide: FileStore, useClass: DiskFileStore }, FilesService],
  exports: [FileStore, FilesService],
})
export class FilesModule {}
