import { existsSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { serveWebApp } from './web-app.js';

/** Sin `WEB_DIST_PATH`, si el SPA compilado está junto a la API (`apps/web/dist`) se sirve igual. */
function webDistPath(): string | undefined {
  if (process.env.WEB_DIST_PATH) return process.env.WEB_DIST_PATH;
  const sibling = path.resolve(import.meta.dirname, '../../web/dist');
  return existsSync(path.join(sibling, 'index.html')) ? sibling : undefined;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Al recibir SIGTERM (docker stop) se cierran el pool de la BD y el servidor ordenadamente.
  app.enableShutdownHooks();
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  const webDist = webDistPath();
  if (webDist) serveWebApp(app, webDist);
  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
