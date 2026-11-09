import { EmailTransport, type DeliveryResult, type EmailMessage } from '../../src/notifications/email.js';

/** Captura los emails en memoria: los tests verifican destinatarios, contenido y adjuntos sin SMTP. */
export class FakeEmailTransport extends EmailTransport {
  readonly sent: EmailMessage[] = [];
  failNext = false;

  async deliver(message: EmailMessage): Promise<DeliveryResult> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('SMTP caído');
    }
    this.sent.push(message);
    return 'SIMULADO';
  }

  last(): EmailMessage {
    return this.sent[this.sent.length - 1]!;
  }

  clear(): void {
    this.sent.length = 0;
  }
}
