import { AsyncLocalStorage } from 'node:async_hooks';
import { Inject, Injectable } from '@nestjs/common';
import type { Knex } from 'knex';
import { KNEX } from './knex-token.js';

/**
 * Límite transaccional: los services ejecutan unidades de trabajo atómicas sin conocer Knex.
 * Un `run` anidado se une a la transacción en curso.
 */
export abstract class Transactions {
  abstract run<Result>(work: () => Promise<Result>): Promise<Result>;
}

/**
 * Conexión que usan los adaptadores Knex: la transacción activa del contexto asíncrono
 * o, si no hay ninguna, el Knex base.
 */
@Injectable()
export class KnexConnection {
  private readonly activeTransaction = new AsyncLocalStorage<Knex.Transaction>();

  constructor(@Inject(KNEX) private readonly base: Knex) {}

  current(): Knex {
    return this.activeTransaction.getStore() ?? this.base;
  }

  runInTransaction<Result>(work: () => Promise<Result>): Promise<Result> {
    if (this.activeTransaction.getStore()) return work();
    return this.base.transaction((transaction) => this.activeTransaction.run(transaction, work));
  }
}

@Injectable()
export class KnexTransactions extends Transactions {
  constructor(private readonly connection: KnexConnection) {
    super();
  }

  run<Result>(work: () => Promise<Result>): Promise<Result> {
    return this.connection.runInTransaction(work);
  }
}
