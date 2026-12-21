import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import request = require('supertest');

import {
  TestMongoDataServicesModule,
  closeInMongodConnection,
} from '../utils/in-memory-mongo';
import { createFakeStorage } from '../utils/fake-storage';
import { signUpMock, createUserMock } from '../mocks/user';
import { adoptionFactory } from '../factories/adoption';
import { AuthModule } from '../../src/modules/auth.module';
import { UserModule } from '../../src/modules/user.module';
import { PetModule } from '../../src/modules/pet.module';
import { ErrorMapperInterceptor } from '../../src/infra/interceptors/error-mapper.interceptor';
import { STORAGE_PROVIDER } from '../../src/core/application/services/storage-provider.service';

const setup = async () => {
  const storage = createFakeStorage();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      TestMongoDataServicesModule,
      UserModule,
      AuthModule,
      PetModule,
      ConfigModule.forRoot({ isGlobal: true }),
    ],
  })
    .overrideProvider(STORAGE_PROVIDER)
    .useValue(storage)
    .compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalInterceptors(new ErrorMapperInterceptor());
  await app.init();

  const server = app.getHttpServer();

  const signUp = async (body: object = signUpMock) => {
    const { body: credentials } = await request(server)
      .post('/api/v1/auth/signUp')
      .send(body)
      .expect(201);

    return credentials as {
      accessToken: string;
      refreshToken: string;
      sessionId: string;
    };
  };

  return { app, server, storage, signUp };
};

describe('Delete account (e2e)', () => {
  afterEach(closeInMongodConnection);

  describe('POST /auth/deleteAccount', () => {
    it('requires authentication', async () => {
      const { app, server } = await setup();

      await request(server)
        .post('/api/v1/auth/deleteAccount')
        .send({ password: createUserMock.password })
        .expect(401);

      await app.close();
    });

    it('rejects a wrong password and leaves the account working', async () => {
      const { app, server, signUp } = await setup();
      const { accessToken } = await signUp();

      await request(server)
        .post('/api/v1/auth/deleteAccount')
        .auth(accessToken, { type: 'bearer' })
        .send({ password: 'not-the-password' })
        .expect(403);

      await request(server)
        .post('/api/v1/auth/signIn')
        .send({
          email: createUserMock.email,
          password: createUserMock.password,
        })
        .expect(201);

      await app.close();
    });

    it('deletes the account: no sign-in, no refresh, email free to reuse', async () => {
      const { app, server, signUp } = await setup();
      const { accessToken, refreshToken, sessionId } = await signUp();

      await request(server)
        .post('/api/v1/auth/deleteAccount')
        .auth(accessToken, { type: 'bearer' })
        .send({ password: createUserMock.password })
        .expect(201);

      await request(server)
        .post('/api/v1/auth/signIn')
        .send({
          email: createUserMock.email,
          password: createUserMock.password,
        })
        .expect(401);

      await request(server)
        .get('/api/v1/auth/refresh')
        .auth(refreshToken, { type: 'bearer' })
        .set('session-id', sessionId)
        .expect(403);

      await signUp();

      await app.close();
    });

    it('rejects the access token issued before the deletion', async () => {
      const { app, server, signUp } = await setup();
      const { accessToken } = await signUp();

      await request(server)
        .post('/api/v1/auth/deleteAccount')
        .auth(accessToken, { type: 'bearer' })
        .send({ password: createUserMock.password })
        .expect(201);

      await request(server)
        .get('/api/v1/auth/me')
        .auth(accessToken, { type: 'bearer' })
        .expect(401);

      await app.close();
    });

    it("deletes an owner's pet photos from storage", async () => {
      const { app, server, storage, signUp } = await setup();
      const { accessToken } = await signUp();
      await request(server)
        .post('/api/v1/auth/completeSignUp')
        .auth(accessToken, { type: 'bearer' })
        .send({ role: 'owner' })
        .expect(201);
      await request(server)
        .post('/api/v1/pets')
        .auth(accessToken, { type: 'bearer' })
        .send(adoptionFactory.build({ photos: ['http://s3/uploads/a.jpg'] }))
        .expect(201);

      await request(server)
        .post('/api/v1/auth/deleteAccount')
        .auth(accessToken, { type: 'bearer' })
        .send({ password: createUserMock.password })
        .expect(201);

      expect(storage.deleteByUrls).toHaveBeenCalledWith([
        'http://s3/uploads/a.jpg',
      ]);

      await app.close();
    });
  });
});
