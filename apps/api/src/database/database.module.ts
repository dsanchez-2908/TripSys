import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import knex, { type Knex } from 'knex';
import type { Env } from '../config/env.schema.js';
import { buildKnexConfig } from './knex-config.js';
import { KNEX } from './knex-token.js';
import { KnexConnection, KnexTransactions, Transactions } from './transactions.js';

export { KNEX };

@Global()
@Module({
  providers: [
    {
      provide: KNEX,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        knex(
          buildKnexConfig({
            host: config.get('DB_HOST', { infer: true }),
            port: config.get('DB_PORT', { infer: true }),
            user: config.get('DB_USER', { infer: true }),
            password: config.get('DB_PASSWORD', { infer: true }),
            database: config.get('DB_NAME', { infer: true }),
          }),
        ),
    },
    KnexConnection,
    { provide: Transactions, useClass: KnexTransactions },
  ],
  exports: [KNEX, KnexConnection, Transactions],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(KNEX) private readonly database: Knex) {}

  onApplicationShutdown(): Promise<void> {
    return this.database.destroy();
  }
}
