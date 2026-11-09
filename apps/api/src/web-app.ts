import path from 'node:path';
import express from 'express';
import type { NestExpressApplication } from '@nestjs/platform-express';

/** En producción la API sirve el SPA en `/` y expone `/api/*` (una sola imagen). */
export function serveWebApp(app: NestExpressApplication, distPath: string): void {
  const root = path.resolve(distPath);
  app.use(express.static(root));
  // Fallback de SPA: toda ruta que no sea /api ni un archivo vuelve al index.
  app.use((request: express.Request, response: express.Response, next: express.NextFunction) => {
    if (request.method !== 'GET' || request.path.startsWith('/api')) return next();
    response.sendFile(path.join(root, 'index.html'));
  });
}
