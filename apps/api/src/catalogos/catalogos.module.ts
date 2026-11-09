import { Module } from '@nestjs/common';
import { CatalogosController } from './catalogos.controller.js';
import { CatalogosRepository, KnexCatalogosRepository } from './catalogos.repository.js';
import { CatalogosService } from './catalogos.service.js';

@Module({
  controllers: [CatalogosController],
  providers: [{ provide: CatalogosRepository, useClass: KnexCatalogosRepository }, CatalogosService],
  exports: [CatalogosService],
})
export class CatalogosModule {}
