import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { serveWebApp } from './web-app.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Al recibir SIGTERM (docker stop) se cierran el pool de la BD y el servidor ordenadamente.
  app.enableShutdownHooks();
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  if (process.env.WEB_DIST_PATH) serveWebApp(app, process.env.WEB_DIST_PATH);
  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
