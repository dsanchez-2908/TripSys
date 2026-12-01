import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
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
import type { Alumno, AlumnoPerfil, Novedad } from './alumnos.repository.js';
import { alumnosToXlsx } from './alumnos-xlsx.js';
import { AlumnosService } from './alumnos.service.js';

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === '' ? null : value))
    .nullable();

const usernameSchema = z
  .string()
  .trim()
  .regex(/^[\p{L}\d._@-]{3,100}$/u, 'Usá 3 a 100 caracteres: letras, números, punto, guion, guion bajo o @');
const dniSchema = z.string().trim().min(6).max(20);

const createSchema = z.object({
  username: usernameSchema,
  provisionalPassword: z.string().min(1),
  nombre: z.string().trim().min(1).max(100),
  apellido: z.string().trim().min(1).max(100),
  dni: dniSchema,
  email: z.email('Ingresá un email válido: ahí se envía la clave provisoria').max(200),
});

const contactFields = {
  nacimiento: z.iso.date().nullable().optional(),
  nacionalidad: nullableText(60).optional(),
  genero: nullableText(30).optional(),
  email: nullableText(200).pipe(z.email().nullable()).optional(),
  telefono: nullableText(40).optional(),
  domicilio: nullableText(200).optional(),
  localidad: nullableText(100).optional(),
  provincia: nullableText(100).optional(),
  pais: nullableText(100).optional(),
};

const adminUpdateSchema = z.object({
  nombre: z.string().trim().min(1).max(100).optional(),
  apellido: z.string().trim().min(1).max(100).optional(),
  dni: dniSchema.optional(),
  ...contactFields,
});

/** El alumno no cambia nombre, apellido ni documento: los fija Administración en el alta. */
const ownUpdateSchema = z.object(contactFields);

const perfilSchema = z.object({
  institucion: nullableText(200),
  carrera: nullableText(200),
  estadoAvance: nullableText(100),
  estudiosPrevios: nullableText(4000),
  experienciaLaboral: nullableText(4000),
  intereses: nullableText(4000),
  otrosDatos: nullableText(4000),
});

const novedadSchema = z.object({ texto: z.string().trim().min(1).max(4000) });
const resetSchema = z.object({ provisionalPassword: z.string().min(1) });
const optionalFilterText = z.string().trim().max(100).optional();
const booleanQuery = z.enum(['true', 'false']).transform((value) => value === 'true');
const listQuerySchema = z.object({
  search: z.string().trim().optional(),
  estado: z.enum(['ACTIVO', 'INACTIVO']).optional(),
  nombre: optionalFilterText,
  apellido: optionalFilterText,
  dni: optionalFilterText,
  email: optionalFilterText,
  usuario: optionalFilterText,
  telefono: optionalFilterText,
  localidad: optionalFilterText,
  provincia: optionalFilterText,
  pais: optionalFilterText,
  nacionalidad: optionalFilterText,
  genero: optionalFilterText,
  perfilCompleto: booleanQuery.optional(),
  altaDesde: z.iso.date().optional(),
  altaHasta: z.iso.date().optional(),
  propuestaId: z.coerce.number().int().positive().optional(),
  edicionId: z.coerce.number().int().positive().optional(),
});

@Controller('alumnos')
export class AlumnosController {
  constructor(private readonly alumnos: AlumnosService) {}

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get()
  list(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>): Promise<Alumno[]> {
    return this.alumnos.list(Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined)));
  }

  /** Planilla Excel con los datos principales, con los mismos filtros del listado. Va antes de `:id` para no confundirse con un id. */
  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get('export')
  async exportXlsx(@Query(new ZodValidationPipe(listQuerySchema)) query: z.infer<typeof listQuerySchema>, @Res() response: Response): Promise<void> {
    const alumnos = await this.alumnos.list(Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '' && value !== undefined)));
    response.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    response.setHeader('Content-Disposition', 'attachment; filename="alumnos.xlsx"');
    response.setHeader('Cache-Control', 'private, no-store');
    response.send(await alumnosToXlsx(alumnos));
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR', 'CONTADURIA')
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<Alumno> {
    return this.alumnos.get(id);
  }

  /** Alta parcial (circuito A): nombre, documento y usuario inicial con clave provisoria. */
  @Roles('ADMINISTRADOR')
  @Post()
  create(@Body(new ZodValidationPipe(createSchema)) body: z.infer<typeof createSchema>): Promise<Alumno> {
    return this.alumnos.createWithAccount({
      username: body.username,
      nombre: body.nombre,
      apellido: body.apellido,
      dni: body.dni,
      email: body.email,
      password: body.provisionalPassword,
      mustChangePassword: true,
    });
  }

  @Roles('ADMINISTRADOR')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(adminUpdateSchema)) body: z.infer<typeof adminUpdateSchema>,
  ): Promise<Alumno> {
    return this.alumnos.update(id, body);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/reset-password')
  @HttpCode(204)
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(resetSchema)) body: z.infer<typeof resetSchema>,
  ): Promise<void> {
    await this.alumnos.resetPassword(id, body.provisionalPassword);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/perfil')
  perfil(@Param('id', ParseIntPipe) id: number): Promise<AlumnoPerfil> {
    return this.alumnos.getPerfil(id);
  }

  @Roles('ADMINISTRADOR')
  @Put(':id/perfil')
  savePerfil(
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(perfilSchema)) body: z.infer<typeof perfilSchema>,
  ): Promise<AlumnoPerfil> {
    return this.alumnos.savePerfil(id, body);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/novedades')
  novedades(@Param('id', ParseIntPipe) id: number): Promise<Novedad[]> {
    return this.alumnos.listNovedades(id);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/novedades')
  addNovedad(
    @CurrentUser() user: CurrentUserData,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodValidationPipe(novedadSchema)) body: z.infer<typeof novedadSchema>,
  ): Promise<Novedad[]> {
    return this.alumnos.addNovedad(id, user, body.texto);
  }

  @Roles('ADMINISTRADOR')
  @Post(':id/foto')
  @UseInterceptors(FileInterceptor('file'))
  uploadPhoto(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File): Promise<Alumno> {
    return this.alumnos.uploadPhoto(id, file);
  }

  @Roles('ADMINISTRADOR', 'SUPERVISOR')
  @Get(':id/foto')
  async photo(@Param('id', ParseIntPipe) id: number, @Res() response: Response): Promise<void> {
    await sendPhoto(await this.alumnos.photo(id), response);
  }
}

/** Legajo propio: el alumno completa y consulta sus datos sin pasar por Administración. */
@Roles('ALUMNO')
@Controller('mi-legajo')
export class MiLegajoController {
  constructor(private readonly alumnos: AlumnosService) {}

  @Get()
  get(@CurrentUser() user: CurrentUserData): Promise<Alumno> {
    return this.alumnos.ownLegajo(user);
  }

  @Patch()
  async update(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(ownUpdateSchema)) body: z.infer<typeof ownUpdateSchema>,
  ): Promise<Alumno> {
    return this.alumnos.update((await this.alumnos.ownLegajo(user)).id, body);
  }

  @Get('perfil')
  async perfil(@CurrentUser() user: CurrentUserData): Promise<AlumnoPerfil> {
    return this.alumnos.getPerfil((await this.alumnos.ownLegajo(user)).id);
  }

  @Put('perfil')
  async savePerfil(
    @CurrentUser() user: CurrentUserData,
    @Body(new ZodValidationPipe(perfilSchema)) body: z.infer<typeof perfilSchema>,
  ): Promise<AlumnoPerfil> {
    return this.alumnos.savePerfil((await this.alumnos.ownLegajo(user)).id, body);
  }

  @Post('foto')
  @UseInterceptors(FileInterceptor('file'))
  async uploadPhoto(@CurrentUser() user: CurrentUserData, @UploadedFile() file: Express.Multer.File): Promise<Alumno> {
    return this.alumnos.uploadPhoto((await this.alumnos.ownLegajo(user)).id, file);
  }

  @Get('foto')
  async photo(@CurrentUser() user: CurrentUserData, @Res() response: Response): Promise<void> {
    await sendPhoto(await this.alumnos.photo((await this.alumnos.ownLegajo(user)).id), response);
  }
}

async function sendPhoto(photo: { content: Buffer; contentType: string } | null, response: Response): Promise<void> {
  if (!photo) throw new NotFoundException('El alumno no tiene foto');
  response.setHeader('Content-Type', photo.contentType);
  response.setHeader('Cache-Control', 'private, max-age=60');
  response.send(photo.content);
}
