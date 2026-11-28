export type RecoveryTokenRecord = { id: number; userId: number; expiresAt: Date; usedAt: Date | null };

export type AccessRequest = {
  id: number;
  nombre: string;
  contacto: string;
  identificador: string | null;
  mensaje: string | null;
  estado: 'PENDIENTE' | 'ATENDIDA';
  usuarioObjetivoId: number | null;
  usuarioObjetivo: string | null;
  atendidaPor: string | null;
  atendidaAt: Date | null;
  observacion: string | null;
  createdAt: Date;
};

export type NewAccessRequest = { nombre: string; contacto: string; identificador: string | null; mensaje: string | null };

/** Puerto de persistencia de recuperación de acceso; el adaptador Knex está en `knex-recovery.repository.ts`. */
export abstract class RecoveryRepository {
  abstract createToken(userId: number, tokenHash: string, expiresAt: Date, createdAt: Date): Promise<void>;
  abstract lastTokenAt(userId: number): Promise<Date | null>;
  abstract findToken(tokenHash: string): Promise<RecoveryTokenRecord | null>;
  abstract markUsed(userId: number, at: Date): Promise<void>;
  abstract createAccessRequest(request: NewAccessRequest): Promise<number>;
  abstract listAccessRequests(estado?: 'PENDIENTE' | 'ATENDIDA'): Promise<AccessRequest[]>;
  abstract findAccessRequest(id: number): Promise<AccessRequest | null>;
  abstract resolveAccessRequest(id: number, input: { atendidaPorId: number; usuarioObjetivoId: number | null; observacion: string | null; at: Date }): Promise<void>;
}
