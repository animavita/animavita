import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';

import {
  TestMongoDataServicesModule,
  closeInMongodConnection,
} from '../utils/in-memory-mongo';
import { AuthModule } from '../../src/modules/auth.module';
import { UserModule } from '../../src/modules/user.module';
import { ReportModule } from '../../src/modules/report.module';
import { AuthService } from '../../src/auth/auth.service';
import SignIn from '../../src/core/application/usecases/common/sign-in/sign-in';
import CompleteSignUp from '../../src/core/application/usecases/common/complete-sign-up/complete-sign-up';
import PostPetForAdoption from '../../src/core/application/usecases/owner/post-pet-for-adoption/post-pet-for-adoption';
import { ErrorMapperInterceptor } from '../../src/infra/interceptors/error-mapper.interceptor';
import { userFactory } from '../factories/user';
import { adoptionFactory } from '../factories/adoption';
import { createFakeStorage } from '../utils/fake-storage';
import { STORAGE_PROVIDER } from '../../src/core/application/services/storage-provider.service';

describe('POST /api/v1/reports (e2e)', () => {
  let app: INestApplication;
  let adopterToken: string;
  let petId: string;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [
        TestMongoDataServicesModule,
        UserModule,
        AuthModule,
        ReportModule,
        ConfigModule.forRoot({ isGlobal: true }),
      ],
      providers: [PostPetForAdoption],
    })
      .overrideProvider(STORAGE_PROVIDER)
      .useValue(createFakeStorage())
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalInterceptors(new ErrorMapperInterceptor());
    await app.init();

    const authService = moduleFixture.get(AuthService);
    const completeSignUp = moduleFixture.get(CompleteSignUp);
    const signIn = moduleFixture.get(SignIn);

    const owner = userFactory.build();
    const { id: ownerId } = await authService.signUp({
      ...owner,
      acceptedTerms: true,
    });
    await completeSignUp.execute(ownerId, { role: 'owner' });
    ({ id: petId } = await moduleFixture
      .get(PostPetForAdoption)
      .execute(adoptionFactory.build(), ownerId));

    const adopter = userFactory.build();
    const { id: adopterId } = await authService.signUp({
      ...adopter,
      acceptedTerms: true,
    });
    await completeSignUp.execute(adopterId, { role: 'adopter' });
    ({ accessToken: adopterToken } = await signIn.execute({
      email: adopter.email,
      password: adopter.password,
    }));
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });

  const report = (body: object) =>
    request(app.getHttpServer())
      .post('/api/v1/reports')
      .auth(adopterToken, { type: 'bearer' })
      .send(body);

  it('stores a report once, and is a conflict the second time', async () => {
    const body = { target: { type: 'pet', id: petId }, reason: 'fake_or_scam' };

    const first = await report(body).expect(201);
    expect(first.body).toEqual({ id: expect.any(String) });

    await report(body).expect(409);
  });

  it('rejects a request without a token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/reports')
      .send({ target: { type: 'pet', id: petId }, reason: 'other' })
      .expect(401);
  });

  it('rejects a comment that is not text', async () => {
    await report({
      target: { type: 'pet', id: petId },
      reason: 'other',
      comment: 123,
    }).expect(422);
  });

  it('rejects an unknown reason', async () => {
    await report({
      target: { type: 'pet', id: petId },
      reason: 'boring',
    }).expect(422);
  });
});
