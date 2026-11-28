import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import type { CurrentUser as CurrentUserData } from '../users/current-user.js';
import { DOCUMENT_TYPES, PAGO_ESTADOS } from './pago.domain.js';
import { pagosToCsv } from './pagos-csv.js';
import type { Pago, PagoFilter, SolicitudFactura } from './pagos.repository.js';
import { type CuotaPendienteView, type DatosTransferencia, type InformPagoInput, PagosService, type PagosDeAlumno } from './pagos.service.js';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const emptyToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);
const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional()).transform((value) => value ?? null);

const facturaSchema = z.object({
  tipoComprobante: optionalText(30),
  razonSocial: z.string().trim().min(1).max(200),
  tipoDocumento: z.enum(DOCUMENT_TYPES),
  numeroDocumento: z.string().trim().min(1).max(20),
  condicionFiscalId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()).transform((value) => value ?? null),
  domicilioFiscal: optionalText(250),
  emailFacturacion: z.preprocess(emptyToUndefined, z.email().max(200).optional()).transform((value) => value ?? null),
});

/** Los datos llegan como multipart: números como texto y la factura como JSON dentro de un campo. */
const informSchema = z
  .object({
    inscripcionId: z.coerce.number().int().positive(),
    cuotaId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    medioPagoId: z.coerce.number().int().positive(),
    importe: z.coerce.number().positive(),
    fecha: z.iso.date(),
    solicitaFactura: z.preprocess((value) => value === true || value === 'true', z.boolean()),
    factura: z.preprocess((value) => {
      if (typeof value !== 'string' || value.trim() === '') return undefined;
      try {
        return JSON.parse(value);
      } catch {
        return 'invalid';
      }
    }, facturaSchema.optional()),
  })
  .transform((value): InformPagoInput => {
    if (value.solicitaFactura && !value.factura) throw new BadRequestException('Completá los datos de facturación');
    return {
      inscripcionId: value.inscripcionId,
      cuotaId: value.cuotaId ?? null,
      medioPagoId: value.medioPagoId,
      importe: value.importe,
      fecha: value.fecha,
      factura: value.solicitaFactura ? (value.factura ?? null) : null,
    };
  });

const rejectSchema = z.object({ motivo: z.string().trim().min(1).max(300) });
const manageSchema = z.object({ observacion: optionalText(300) });

const booleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true');
const listQuerySchema = z.object({
  estado: z.enum(PAGO_ESTADOS).optional(),
  alumnoId: z.coerce.number().int().positive().optional(),
  alumno: z.string().trim().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  medioPagoId: z.coerce.number().int().positive().optional(),
  desde: z.iso.date().optional(),
  hasta: z.iso.date().optional(),
  importeDesde: z.coerce.number().min(0).optional(),
  importeHasta: z.coerce.number().min(0).optional(),
  solicitaFactura: booleanQuery.optional(),
  facturaEstado: z.enum(['SIN_SOLICITUD', 'PENDIENTE', 'GESTIONADA']).optional(),
  manual: booleanQuery.optional(),
  search: z.string().trim().optional(),
});
const facturasQuerySchema = z.object({ estado: z.enum(['PENDIENTE', 'GESTIONADA']).optional(), search: z.string().trim().optional() });
const vencidasQuerySchema = z.object({ search: z.string().trim().optional() });

const upload = () => UseInterceptors(FileInterceptor('comprobante', { limits: { fileSize: MAX_UPLOAD_BYTES } }));
const uploadFactura = () => UseInterceptors(FileInterceptor('factura', { limits: { fileSize: MAX_UPLOAD_BYTES } }));

async function sendFile(file: { content: Buffer; contentType: string; nombre: string }, response: Response): Promise<void> {
  response.setHeader('Content-Type', file.contentType);
  response.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(file.nombre)}`);
  response.setHeader('Cache-Control', 'private, no-store');
  response.send(file.content);
}

/** Validación y consulta de pagos: Administración y Contaduría validan; Supervisión solo consulta. */
@Controller()
export class PagosController {
  constructor(private readonly pagos: PagosService) {}

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('pagos')
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Pago[]> {
    return this.pagos.list(toFilter(query));
  }

  /** Mismo filtro que la consulta, en CSV para Excel. Va antes de `pagos/:id` para no confundirse con un id. */
  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('pagos/export')
  async exportCsv(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>, @Res() response: Response): Promise<void> {
    const csv = pagosToCsv(await this.pagos.list(toFilter(query)));
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    response.setHeader('Content-Disposition', 'attachment; filename="pagos.csv"');
    response.setHeader('Cache-Control', 'private, no-store');
    response.send(csv);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('pagos/:id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Pago> {
    return this.pagos.get(id);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA')
  @Post('pagos/manual')
  @upload()
  registerManual(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(informSchema)) body: InformPagoInput,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<Pago> {
    return this.pagos.registerManual(user, body, file);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA')
  @Post('pagos/:id/aprobar')
  @HttpCode(200)
  approve(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number): Promise<Pago> {
    return this.pagos.approve(user, id);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA')
  @Post('pagos/:id/rechazar')
  @HttpCode(200)
  reject(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(rejectSchema)) body: z.infer<typeof rejectSchema>,
  ): Promise<Pago> {
    return this.pagos.reject(user, id, body.motivo);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('pagos/:id/comprobante')
  async comprobante(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number, @Res() response: Response): Promise<void> {
    await sendFile(await this.pagos.comprobante(user, id), response);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('pagos/:id/factura')
  async factura(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number, @Res() response: Response): Promise<void> {
    await sendFile(await this.pagos.factura(user, id), response);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('facturas')
  facturas(@Query(new ZodValidationPipe(facturasQuerySchema)) query: z.infer<typeof facturasQuerySchema>): Promise<SolicitudFactura[]> {
    return this.pagos.listFacturas({ estado: query.estado, search: query.search || undefined });
  }

  /** Sube el archivo de la factura emitida: gestiona la solicitud y avisa al alumno. También sirve para reemplazarlo. */
  @Roles('ADMINISTRADOR', 'CONTADURIA')
  @Post('facturas/:id/archivo')
  @HttpCode(200)
  @uploadFactura()
  cargarFactura(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(manageSchema)) body: z.infer<typeof manageSchema>,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<SolicitudFactura> {
    return this.pagos.cargarFactura(user, id, file, body.observacion);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('cuotas/vencidas')
  vencidas(@Query(new ZodValidationPipe(vencidasQuerySchema)) query: z.infer<typeof vencidasQuerySchema>): Promise<CuotaPendienteView[]> {
    return this.pagos.cuotasVencidas(query.search || undefined);
  }

  @Roles('ADMINISTRADOR', 'CONTADURIA', 'SUPERVISOR')
  @Get('alumnos/:id/pagos')
  deAlumno(@Param('id', ParseIntPipe) id: number): Promise<PagosDeAlumno> {
    return this.pagos.pagosDeAlumno(id);
  }
}

/** Autogestión del alumno: informa sus pagos con comprobante y consulta los suyos. */
@Roles('ALUMNO')
@Controller()
export class MisPagosController {
  constructor(private readonly pagos: PagosService) {}

  @Post('mis-pagos')
  @upload()
  inform(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(informSchema)) body: InformPagoInput,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<Pago> {
    return this.pagos.inform(user, body, file);
  }

  @Get('mi-legajo/pagos')
  mine(@CurrentUser() user: CurrentUserData): Promise<PagosDeAlumno> {
    return this.pagos.pagosDeAlumno(user.alumnoId ?? -1);
  }

  @Get('mis-pagos/:id/comprobante')
  async comprobante(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number, @Res() response: Response): Promise<void> {
    await sendFile(await this.pagos.comprobante(user, id), response);
  }

  @Get('mis-pagos/:id/factura')
  async factura(@CurrentUser() user: CurrentUserData, @Param('id', ParseIntPipe) id: number, @Res() response: Response): Promise<void> {
    await sendFile(await this.pagos.factura(user, id), response);
  }

  /** Alias/CBU al que el alumno transfiere, para mostrarlos al informar el pago. */
  @Get('autogestion/datos-transferencia')
  datosTransferencia(): Promise<DatosTransferencia> {
    return this.pagos.datosTransferencia();
  }
}

function toFilter(query: z.infer<typeof listQuerySchema>): PagoFilter {
  return { ...query, search: query.search || undefined, alumno: query.alumno || undefined };
}
