import { randomUUID } from 'node:crypto';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Request } from 'express';

/**
 * Las excepciones HTTP (validación, 401, 404, 409...) salen tal cual. Cualquier otro error
 * se loguea con un id de referencia y se responde sin filtrar detalles internos.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const { httpAdapter } = this.httpAdapterHost;

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      httpAdapter.reply(
        http.getResponse(),
        typeof body === 'string' ? { statusCode: exception.getStatus(), message: body } : body,
        exception.getStatus(),
      );
      return;
    }

    const request = http.getRequest<Request>();
    const errorId = randomUUID().slice(0, 8);
    this.logger.error(
      `[${errorId}] ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    const unavailable = isDatabaseUnavailable(exception);
    const status = unavailable ? HttpStatus.SERVICE_UNAVAILABLE : HttpStatus.INTERNAL_SERVER_ERROR;
    httpAdapter.reply(
      http.getResponse(),
      {
        statusCode: status,
        error: HttpStatus[status],
        message: `${unavailable ? 'No se pudo acceder a la base de datos.' : 'Error interno del servidor.'} (ref: ${errorId})`,
        errorId,
      },
      status,
    );
  }
}

function isDatabaseUnavailable(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || code === 'PROTOCOL_CONNECTION_LOST';
}
