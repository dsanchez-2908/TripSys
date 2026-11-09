import { Global, Injectable, Module } from '@nestjs/common';
import { KnexConnection } from '../database/transactions.js';

export type HistoryEntry = {
  entity: string;
  entityId: number;
  action: string;
  detail?: Record<string, unknown>;
  /** `null` = acción del sistema (barridos automáticos, promoción de lista de espera). */
  userId: number | null;
};

export type HistoryRecord = {
  action: string;
  detail: Record<string, unknown> | null;
  userId: number | null;
  at: string;
};

/** Registro de trazabilidad de entidades (inscripciones, pagos, facturas). Escribe en la transacción en curso. */
export abstract class History {
  abstract record(entry: HistoryEntry): Promise<void>;
  abstract list(entity: string, entityId: number): Promise<HistoryRecord[]>;
}

@Injectable()
export class KnexHistory extends History {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  async record(entry: HistoryEntry): Promise<void> {
    await this.connection.current()('TD_HISTORIAL').insert({
      dsEntidad: entry.entity,
      cdEntidad: entry.entityId,
      dsAccion: entry.action,
      dsDetalle: entry.detail ? JSON.stringify(entry.detail) : null,
      cdUsuario: entry.userId,
    });
  }

  async list(entity: string, entityId: number): Promise<HistoryRecord[]> {
    const rows = await this.connection
      .current()('TD_HISTORIAL')
      .where({ dsEntidad: entity, cdEntidad: entityId })
      .orderBy('cdHistorial');
    return rows.map((row) => ({
      action: row.dsAccion,
      detail: typeof row.dsDetalle === 'string' ? JSON.parse(row.dsDetalle) : (row.dsDetalle ?? null),
      userId: row.cdUsuario,
      at: new Date(`${String(row.feHistorial).replace(' ', 'T')}Z`).toISOString(),
    }));
  }
}

@Global()
@Module({
  providers: [{ provide: History, useClass: KnexHistory }],
  exports: [History],
})
export class HistoryModule {}
