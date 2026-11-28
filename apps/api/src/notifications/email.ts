import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Env } from '../config/env.schema.js';
import { KnexConnection } from '../database/transactions.js';
import { SettingsService } from '../settings/settings.service.js';

export type EmailAttachment = { filename: string; content: Buffer };

export type EmailMessage = {
  to: string[];
  subject: string;
  text: string;
  html: string;
  attachments?: EmailAttachment[];
};

export type DeliveryResult = 'ENVIADO' | 'SIMULADO';

const SMTP_TIMEOUT_MS = 10_000;

/** Envío real de un email: el puerto detrás del cual vive SMTP (en desarrollo, el log o un fake). */
export abstract class EmailTransport {
  abstract deliver(message: EmailMessage): Promise<DeliveryResult>;
}

/**
 * SMTP configurable desde la pantalla de Configuración. Sin servidor configurado el mensaje solo se
 * registra en el log (modo desarrollo); la clave SMTP viene de la variable de entorno, no de la BD.
 */
@Injectable()
export class ConfiguredEmailTransport extends EmailTransport {
  private readonly logger = new Logger('Email');

  constructor(
    private readonly settings: SettingsService,
    private readonly config: ConfigService<Env, true>,
  ) {
    super();
  }

  async deliver(message: EmailMessage): Promise<DeliveryResult> {
    const smtp = await this.settings.smtp();
    if (!smtp.host) {
      this.logger.log(`[SIMULADO] Para: ${message.to.join(', ')} · ${message.subject}\n${message.text}`);
      return 'SIMULADO';
    }
    const password = this.config.get('SMTP_PASSWORD', { infer: true });
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      // Sin SSL directo se exige STARTTLS: a veces Gmail no lo negocia y rechaza con 530 por falta de AUTH.
      requireTLS: !smtp.secure,
      // Un SMTP colgado no debe dejar esperando al alumno que informa un pago.
      connectionTimeout: SMTP_TIMEOUT_MS,
      greetingTimeout: SMTP_TIMEOUT_MS,
      socketTimeout: SMTP_TIMEOUT_MS,
      auth: smtp.user ? { user: smtp.user, pass: password } : undefined,
    });
    await transporter.sendMail({
      from: smtp.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      attachments: message.attachments?.map((attachment) => ({ filename: attachment.filename, content: attachment.content })),
    });
    return 'ENVIADO';
  }
}

/** Envía y deja constancia en `TD_EMAILS`; un fallo de envío nunca rompe la operación que lo originó. */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly transport: EmailTransport,
    private readonly connection: KnexConnection,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    if (message.to.length === 0) return;
    let estado: 'ENVIADO' | 'SIMULADO' | 'ERROR' = 'ENVIADO';
    let error: string | null = null;
    try {
      estado = await this.transport.deliver(message);
    } catch (failure) {
      estado = 'ERROR';
      error = failure instanceof Error ? failure.message.slice(0, 500) : 'Error desconocido';
      this.logger.warn(`No se pudo enviar el email "${message.subject}": ${error}`);
    }
    await this.connection.current()('TD_EMAILS').insert({
      dsDestinatario: message.to.join(', ').slice(0, 300),
      dsAsunto: message.subject.slice(0, 200),
      dsCuerpo: message.text,
      dsAdjunto: message.attachments?.map((attachment) => attachment.filename).join(', ').slice(0, 300) ?? null,
      dsEstado: estado,
      dsError: error,
      feEnvio: estado === 'ERROR' ? null : new Date().toISOString().slice(0, 19).replace('T', ' '),
    });
  }
}
