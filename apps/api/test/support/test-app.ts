import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import type { Knex } from 'knex';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { Clock } from '../../src/common/clock.js';
import { KNEX } from '../../src/database/knex-token.js';
import { FileStore, InMemoryFileStore } from '../../src/files/file-store.js';
import { EmailTransport } from '../../src/notifications/email.js';
import { FakeClock } from './fake-clock.js';
import { FakeEmailTransport } from './fake-email-transport.js';
import { TEST_PROVISIONAL_PASSWORD, loadTestEnv } from './test-env.js';

export const FINAL_PASSWORD = 'Definitiva-1!';

export type Session = ReturnType<typeof request.agent>;

export type TestApp = {
  app: INestApplication;
  clock: FakeClock;
  db: Knex;
  files: InMemoryFileStore;
  emails: FakeEmailTransport;
  /** Sesión autenticada de un usuario del seed (`admin`, `profesor`, `alumno`...). */
  sessionFor(username: string): Promise<Session>;
  anonymous(): Session;
  close(): Promise<void>;
};

type Customize = (builder: TestingModuleBuilder) => TestingModuleBuilder;

export async function createTestApp(customize: Customize = (builder) => builder): Promise<TestApp> {
  loadTestEnv();
  const clock = new FakeClock();
  const files = new InMemoryFileStore();
  const emails = new FakeEmailTransport();
  const builder = customize(
    Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Clock)
      .useValue(clock)
      .overrideProvider(FileStore)
      .useValue(files)
      .overrideProvider(EmailTransport)
      .useValue(emails),
  );
  const module = await builder.compile();
  const app = module.createNestApplication();
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  await app.init();

  const sessionFor = async (username: string): Promise<Session> => {
    const agent = request.agent(app.getHttpServer());
    const final = await agent.post('/api/auth/login').send({ username, password: FINAL_PASSWORD });
    if (final.status === 200) return agent;

    const provisional = await agent.post('/api/auth/login').send({ username, password: TEST_PROVISIONAL_PASSWORD });
    if (provisional.status !== 200) throw new Error(`No se pudo iniciar sesión como ${username}: ${provisional.status}`);
    await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: TEST_PROVISIONAL_PASSWORD, newPassword: FINAL_PASSWORD })
      .expect(204);
    return agent;
  };

  return {
    app,
    clock,
    db: app.get<Knex>(KNEX),
    files,
    emails,
    sessionFor,
    anonymous: () => request.agent(app.getHttpServer()),
    close: () => app.close(),
  };
}
