import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { CATALOGS, type CatalogDefinition, type CatalogItem, type CatalogName, isCatalogName } from './catalog-definitions.js';
import { CatalogosRepository, type CatalogValues } from './catalogos.repository.js';

@Injectable()
export class CatalogosService {
  constructor(private readonly repository: CatalogosRepository) {}

  /** Nombres y etiquetas de los catálogos editables (pantalla de Configuración). */
  describe(): { name: string; label: string; editable: boolean; fields: { key: string; kind: string }[] }[] {
    return Object.entries(CATALOGS).map(([name, definition]) => ({
      name,
      label: definition.label,
      editable: definition.activeColumn !== null,
      fields: definition.fields.map((field) => ({ key: field.key, kind: field.kind })),
    }));
  }

  list(name: string, onlyActive: boolean): Promise<CatalogItem[]> {
    return this.repository.list(this.resolve(name), onlyActive);
  }

  async create(name: string, input: unknown): Promise<CatalogItem> {
    const catalog = this.resolveEditable(name);
    const values = this.parse(catalog, input, false);
    try {
      const id = await this.repository.create(catalog, values);
      return this.getItem(catalog, id);
    } catch (error) {
      throw this.translate(error);
    }
  }

  async update(name: string, id: number, input: unknown): Promise<CatalogItem> {
    const catalog = this.resolveEditable(name);
    await this.getItem(catalog, id);
    const values = this.parse(catalog, input, true);
    try {
      await this.repository.update(catalog, id, values);
    } catch (error) {
      throw this.translate(error);
    }
    return this.getItem(catalog, id);
  }

  async get(name: string, id: number): Promise<CatalogItem> {
    return this.getItem(this.resolve(name), id);
  }

  private async getItem(name: CatalogName, id: number): Promise<CatalogItem> {
    const item = await this.repository.find(name, id);
    if (!item) throw new NotFoundException('Elemento inexistente');
    return item;
  }

  private resolve(name: string): CatalogName {
    if (!isCatalogName(name)) throw new NotFoundException(`Catálogo inexistente: ${name}`);
    return name;
  }

  private resolveEditable(name: string): CatalogName {
    const catalog = this.resolve(name);
    if (CATALOGS[catalog].activeColumn === null) throw new BadRequestException('Este catálogo es fijo y no se edita');
    return catalog;
  }

  /** Valida el cuerpo según los campos propios del catálogo. */
  private parse(name: CatalogName, input: unknown, partial: boolean): CatalogValues {
    const shape: Record<string, z.ZodType> = {
      nombre: z.string().trim().min(1).max(100),
      activo: z.boolean(),
    };
    for (const field of (CATALOGS[name] as CatalogDefinition).fields) {
      const base = field.kind === 'bool' ? z.boolean() : field.kind === 'number' ? z.number().min(0) : z.string().trim().max(200);
      shape[field.key] = field.nullable ? base.nullable() : base;
    }
    const schema = partial ? z.object(shape).partial() : z.object(shape).partial({ activo: true });
    const result = schema.safeParse(input);
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`));
    }
    const values = result.data as CatalogValues;
    if (name === 'becas') this.assertBecaValue(values, partial);
    return values;
  }

  private assertBecaValue(values: CatalogValues, partial: boolean): void {
    const hasPercentage = values.porcentaje !== undefined && values.porcentaje !== null;
    const hasAmount = values.monto !== undefined && values.monto !== null;
    if (hasPercentage && hasAmount) throw new BadRequestException('Una beca es por porcentaje o por monto, no ambos');
    if (!partial && !hasPercentage && !hasAmount) throw new BadRequestException('Indicá el porcentaje o el monto de la beca');
    if (hasPercentage && (values.porcentaje as number) > 100) throw new BadRequestException('El porcentaje no puede superar 100');
    // La BD exige exactamente uno de los dos: al cambiar de tipo se anula el otro.
    if (hasPercentage) values.monto = null;
    if (hasAmount) values.porcentaje = null;
  }

  private translate(error: unknown): Error {
    const code = (error as { code?: string }).code;
    if (code === 'ER_DUP_ENTRY') return new ConflictException('Ya existe un elemento con ese nombre');
    return error as Error;
  }
}
