import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { AnyUser, Roles } from '../auth/decorators.js';
import type { CatalogItem } from './catalog-definitions.js';
import { CatalogosService } from './catalogos.service.js';

@Controller('catalogos')
export class CatalogosController {
  constructor(private readonly catalogos: CatalogosService) {}

  @Roles('ADMINISTRADOR')
  @Get()
  describe(): ReturnType<CatalogosService['describe']> {
    return this.catalogos.describe();
  }

  /** Lectura abierta a todo usuario autenticado: los selectores de los formularios la usan. */
  @AnyUser()
  @Get(':name')
  list(@Param('name') name: string, @Query('todos') all?: string): Promise<CatalogItem[]> {
    return this.catalogos.list(name, all !== 'true');
  }

  @Roles('ADMINISTRADOR')
  @Post(':name')
  create(@Param('name') name: string, @Body() body: unknown): Promise<CatalogItem> {
    return this.catalogos.create(name, body);
  }

  @Roles('ADMINISTRADOR')
  @Patch(':name/:id')
  update(@Param('name') name: string, @Param('id', ParseIntPipe) id: number, @Body() body: unknown): Promise<CatalogItem> {
    return this.catalogos.update(name, id, body);
  }
}
