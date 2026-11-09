import { Module } from '@nestjs/common';
import { CredentialsModule } from '../auth/credentials.module.js';
import { KnexUsersRepository } from './knex-users.repository.js';
import { UsersController } from './users.controller.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [CredentialsModule],
  controllers: [UsersController],
  providers: [{ provide: UsersRepository, useClass: KnexUsersRepository }, UsersService],
  exports: [UsersRepository, UsersService],
})
export class UsersModule {}
