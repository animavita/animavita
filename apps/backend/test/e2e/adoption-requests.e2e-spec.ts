import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import request = require('supertest');
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import {
  TestMongoDataServicesModule,
  closeInMongodConnection,
} from '../utils/in-memory-mongo';
import { AuthModule } from '../../src/modules/auth.module';
import { UserModule } from '../../src/modules/user.module';
import { PetModule } from '../../src/modules/pet.module';
import SignUp from '../../src/core/application/usecases/common/sign-up/sign-up';
import SignIn from '../../src/core/application/usecases/common/sign-in/sign-in';
import { userFactory } from '../factories/user';
import { adoptionFactory } from '../factories/adoption';
import CompleteSignUp from '../../src/core/application/usecases/common/complete-sign-up/complete-sign-up';
import PostPetForAdoption from '../../src/core/application/usecases/owner/post-pet-for-adoption/post-pet-for-adoption';
import { ErrorMapperInterceptor } from '../../src/infra/interceptors/error-mapper.interceptor';
import {
  AdoptionRequestDocument,
  MongoAdoptionRequest,
} from '../../src/infra/mongo/schemas/adoption-request.schema';
import { STORAGE_PROVIDER } from '../../src/core/application/services/storage-provider.service';
import { createFakeStorage } from '../utils/fake-storage';

const setup = async () => {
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
    .useValue(createFakeStorage())
    .compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalInterceptors(new ErrorMapperInterceptor());

  const signUpUsecase = moduleFixture.get<SignUp>(SignUp);
  const signInUsecase = moduleFixture.get<SignIn>(SignIn);
  const completeSignUp = moduleFixture.get<CompleteSignUp>(CompleteSignUp);
  const postPetForAdoption =
    moduleFixture.get<PostPetForAdoption>(PostPetForAdoption);
  const adoptionRequestModel = moduleFixture.get<
    Model<AdoptionRequestDocument>
  >(getModelToken(MongoAdoptionRequest.name));

  await app.init();

  return {
    app,
    signUpUsecase,
    signInUsecase,
    completeSignUp,
    postPetForAdoption,
    adoptionRequestModel,
  };
};

const createOwnerWithPet = async (
  signUpUsecase: SignUp,
  signInUsecase: SignIn,
  completeSignUp: CompleteSignUp,
  postPetForAdoption: PostPetForAdoption,
  phoneNumber?: string,
) => {
  const ownerData = userFactory.build({ phoneNumber });

  const { id: ownerId } = await signUpUsecase.execute({
    ...ownerData,
    acceptedTerms: true,
  });
  await completeSignUp.execute(ownerId, { role: 'owner' });

  const { accessToken: ownerToken } = await signInUsecase.execute({
    email: ownerData.email,
    password: ownerData.password,
  });

  const petData = adoptionFactory.build();
  const { id: petId } = await postPetForAdoption.execute(petData, ownerId);

  return { ownerId, ownerToken, petId };
};

const createAdopter = async (
  signUpUsecase: SignUp,
  signInUsecase: SignIn,
  completeSignUp: CompleteSignUp,
  phoneNumber?: string,
) => {
  const adopterData = userFactory.build({ phoneNumber });

  const { id: adopterId } = await signUpUsecase.execute({
    ...adopterData,
    acceptedTerms: true,
  });
  await completeSignUp.execute(adopterId, { role: 'adopter' });

  const { accessToken: adopterToken } = await signInUsecase.execute({
    email: adopterData.email,
    password: adopterData.password,
  });

  return { adopterId, adopterToken };
};

const placeRequest = async (
  app: INestApplication,
  petId: string,
  adopterToken: string,
) => {
  const { body } = await request(app.getHttpServer())
    .post(`/api/v1/pets/${petId}/request`)
    .auth(adopterToken, { type: 'bearer' })
    .expect(201);

  return body.id as string;
};

const readMyRequests = async (app: INestApplication, token: string) => {
  const { body } = await request(app.getHttpServer())
    .get('/api/v1/adoption-requests/my')
    .auth(token, { type: 'bearer' })
    .expect(200);

  return body;
};

describe('Adoption Requests (e2e)', () => {
  describe('POST /api/v1/pets/:petId/request', () => {
    it('allows adopter to request pet adoption', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );
      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      const { body } = await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(adopterToken, { type: 'bearer' })
        .expect(201);

      expect(body).toEqual({
        id: expect.any(String),
      });

      await app.close();
    });

    it('prevents duplicate requests from the same adopter', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );
      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(adopterToken, { type: 'bearer' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(adopterToken, { type: 'bearer' })
        .expect(409);

      await app.close();
    });

    it('allows multiple adopters to request the same pet', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const { adopterToken: adopterToken1 } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      const { adopterToken: adopterToken2 } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(adopterToken1, { type: 'bearer' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(adopterToken2, { type: 'bearer' })
        .expect(201);

      await app.close();
    });

    it('allows adopter to request multiple different pets', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId: petId1 } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const { petId: petId2 } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId1}/request`)
        .auth(adopterToken, { type: 'bearer' })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId2}/request`)
        .auth(adopterToken, { type: 'bearer' })
        .expect(201);

      await app.close();
    });

    it('fails when owner tries to request adoption', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { ownerToken, petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .auth(ownerToken, { type: 'bearer' })
        .expect(403);

      await app.close();
    });

    it('fails when pet does not exist', async () => {
      const { app, signUpUsecase, signInUsecase, completeSignUp } =
        await setup();

      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post('/api/v1/pets/507f1f77bcf86cd799439011/request')
        .auth(adopterToken, { type: 'bearer' })
        .expect(404);

      await app.close();
    });

    it('fails when user is not authenticated', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .expect(401);

      await app.close();
    });
  });

  afterEach(async () => {
    await closeInMongodConnection();
  });
});

describe('PATCH /api/v1/adoption-requests/:id/cancel (e2e)', () => {
  const setupPendingRequest = async () => {
    const ctx = await setup();
    const { signUpUsecase, signInUsecase, completeSignUp, postPetForAdoption } =
      ctx;

    const owner = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const adopter = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );
    const requestId = await placeRequest(
      ctx.app,
      owner.petId,
      adopter.adopterToken,
    );

    return { ...ctx, owner, adopter, requestId };
  };

  const cancel = (app: INestApplication, requestId: string, token?: string) => {
    const req = request(app.getHttpServer()).patch(
      `/api/v1/adoption-requests/${requestId}/cancel`,
    );
    return token ? req.auth(token, { type: 'bearer' }) : req;
  };

  it('lets the adopter cancel a pending request, and the owner sees it as withdrawn', async () => {
    const { app, owner, adopter, requestId } = await setupPendingRequest();

    await cancel(app, requestId, adopter.adopterToken).expect(200);

    const ownerRequests = await readMyRequests(app, owner.ownerToken);
    expect(ownerRequests).toHaveLength(1);
    expect(ownerRequests[0]).toMatchObject({
      id: requestId,
      status: 'cancelled',
      denialReason: null,
    });

    await app.close();
  });

  it('is a conflict when the request is already cancelled', async () => {
    const { app, adopter, requestId } = await setupPendingRequest();

    await cancel(app, requestId, adopter.adopterToken).expect(200);
    await cancel(app, requestId, adopter.adopterToken).expect(409);

    await app.close();
  });

  it('is a conflict when the owner already denied the request', async () => {
    const { app, owner, adopter, requestId } = await setupPendingRequest();

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(owner.ownerToken, { type: 'bearer' })
      .expect(200);

    await cancel(app, requestId, adopter.adopterToken).expect(409);

    const adopterRequests = await readMyRequests(app, adopter.adopterToken);
    expect(adopterRequests[0]).toMatchObject({
      status: 'denied',
      denialReason: 'rejected_by_owner',
    });

    await app.close();
  });

  it("rejects another adopter cancelling someone else's request", async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      adopter,
      requestId,
    } = await setupPendingRequest();
    const { adopterToken: otherAdopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    await cancel(app, requestId, otherAdopterToken).expect(403);

    const adopterRequests = await readMyRequests(app, adopter.adopterToken);
    expect(adopterRequests[0]).toMatchObject({ status: 'pending' });

    await app.close();
  });

  it('rejects the owner cancelling on the adopter’s behalf', async () => {
    const { app, owner, adopter, requestId } = await setupPendingRequest();

    await cancel(app, requestId, owner.ownerToken).expect(403);

    const adopterRequests = await readMyRequests(app, adopter.adopterToken);
    expect(adopterRequests[0]).toMatchObject({ status: 'pending' });

    await app.close();
  });

  it('fails when the user is not authenticated', async () => {
    const { app, requestId } = await setupPendingRequest();

    await cancel(app, requestId).expect(401);

    await app.close();
  });

  afterEach(async () => {
    await closeInMongodConnection();
  });
});

describe('GET /api/v1/adoption-requests/my (e2e)', () => {
  describe('as adopter', () => {
    it('returns placed requests with pet info', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .set('Authorization', `Bearer ${adopterToken}`);

      const response = await request(app.getHttpServer())
        .get('/api/v1/adoption-requests/my')
        .set('Authorization', `Bearer ${adopterToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        status: 'pending',
        pet: {
          name: expect.any(String),
          breed: expect.any(String),
          type: expect.any(String),
          owner: {
            id: expect.any(String),
            name: expect.any(String),
          },
        },
        adopter: {
          id: expect.any(String),
          name: expect.any(String),
        },
      });

      await app.close();
    });

    it('returns empty array when no requests placed', async () => {
      const { app, signUpUsecase, signInUsecase, completeSignUp } =
        await setup();

      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      const response = await request(app.getHttpServer())
        .get('/api/v1/adoption-requests/my')
        .set('Authorization', `Bearer ${adopterToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);

      await app.close();
    });
  });

  describe('as owner', () => {
    it('returns received requests with pet and adopter info', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { ownerToken, petId } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const { adopterToken } = await createAdopter(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
      );

      await request(app.getHttpServer())
        .post(`/api/v1/pets/${petId}/request`)
        .set('Authorization', `Bearer ${adopterToken}`);

      const response = await request(app.getHttpServer())
        .get('/api/v1/adoption-requests/my')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        status: 'pending',
        pet: {
          name: expect.any(String),
          breed: expect.any(String),
          type: expect.any(String),
          owner: {
            id: expect.any(String),
            name: expect.any(String),
          },
        },
        adopter: {
          name: expect.any(String),
        },
      });

      await app.close();
    });

    it('returns empty array when no requests received', async () => {
      const {
        app,
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      } = await setup();

      const { ownerToken } = await createOwnerWithPet(
        signUpUsecase,
        signInUsecase,
        completeSignUp,
        postPetForAdoption,
      );

      const response = await request(app.getHttpServer())
        .get('/api/v1/adoption-requests/my')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);

      await app.close();
    });
  });

  describe('contact sharing', () => {
    const OWNER_PHONE = '+5511911111111';
    const ADOPTER_PHONE = '+5511922222222';

    const placeRequestBetweenTwoPhones = async () => {
      const ctx = await setup();
      const { ownerToken, petId } = await createOwnerWithPet(
        ctx.signUpUsecase,
        ctx.signInUsecase,
        ctx.completeSignUp,
        ctx.postPetForAdoption,
        OWNER_PHONE,
      );
      const { adopterToken } = await createAdopter(
        ctx.signUpUsecase,
        ctx.signInUsecase,
        ctx.completeSignUp,
        ADOPTER_PHONE,
      );
      const requestId = await placeRequest(ctx.app, petId, adopterToken);

      return { ...ctx, ownerToken, adopterToken, requestId };
    };

    it('leaves both phone numbers out until contact is shared', async () => {
      const { app, ownerToken, adopterToken } =
        await placeRequestBetweenTwoPhones();

      for (const token of [ownerToken, adopterToken]) {
        const [mine] = await readMyRequests(app, token);

        expect(mine.contactShared).toBe(false);
        expect(mine.pet.owner).not.toHaveProperty('phoneNumber');
        expect(mine.adopter).not.toHaveProperty('phoneNumber');
      }

      await app.close();
    });

    it('shows both phone numbers to both parties once contact is shared', async () => {
      const { app, ownerToken, adopterToken, requestId, adoptionRequestModel } =
        await placeRequestBetweenTwoPhones();
      await adoptionRequestModel.updateOne(
        { _id: requestId },
        { contactShared: true },
      );

      for (const token of [ownerToken, adopterToken]) {
        const [mine] = await readMyRequests(app, token);

        expect(mine.contactShared).toBe(true);
        expect(mine.pet.owner.phoneNumber).toBe(OWNER_PHONE);
        expect(mine.adopter.phoneNumber).toBe(ADOPTER_PHONE);
      }

      await app.close();
    });
  });

  describe('authentication', () => {
    it('fails when not authenticated', async () => {
      const { app } = await setup();

      const response = await request(app.getHttpServer()).get(
        '/api/v1/adoption-requests/my',
      );

      expect(response.status).toBe(401);

      await app.close();
    });
  });

  afterEach(async () => {
    await closeInMongodConnection();
  });
});

describe('PATCH /api/v1/adoption-requests/:id/deny (e2e)', () => {
  it('lets the owner deny a pending request, and the adopter sees why', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { ownerToken, petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const requestId = await placeRequest(app, petId, adopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(ownerToken, { type: 'bearer' })
      .expect(200);

    const adopterRequests = await readMyRequests(app, adopterToken);

    expect(adopterRequests).toHaveLength(1);
    expect(adopterRequests[0]).toMatchObject({
      id: requestId,
      status: 'denied',
      denialReason: 'rejected_by_owner',
    });

    await app.close();
  });

  it('is a conflict when the request has already been resolved', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { ownerToken, petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const requestId = await placeRequest(app, petId, adopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(ownerToken, { type: 'bearer' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(ownerToken, { type: 'bearer' })
      .expect(409);

    await app.close();
  });

  it('rejects an owner who does not own the pet', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { ownerToken: otherOwnerToken } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const requestId = await placeRequest(app, petId, adopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(otherOwnerToken, { type: 'bearer' })
      .expect(403);

    const adopterRequests = await readMyRequests(app, adopterToken);
    expect(adopterRequests[0]).toMatchObject({ status: 'pending' });

    await app.close();
  });

  it('leaves the other requests for the same pet pending', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { ownerToken, petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken: firstAdopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );
    const { adopterToken: secondAdopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const deniedRequestId = await placeRequest(app, petId, firstAdopterToken);
    await placeRequest(app, petId, secondAdopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${deniedRequestId}/deny`)
      .auth(ownerToken, { type: 'bearer' })
      .expect(200);

    const ownerRequests = await readMyRequests(app, ownerToken);
    const byStatus = ownerRequests.map(
      ({ status, denialReason }) => `${status}:${denialReason}`,
    );

    expect(byStatus.sort()).toEqual([
      'denied:rejected_by_owner',
      'pending:null',
    ]);

    await app.close();
  });

  it('rejects an adopter trying to deny a request', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const requestId = await placeRequest(app, petId, adopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .auth(adopterToken, { type: 'bearer' })
      .expect(403);

    await app.close();
  });

  it('fails when the user is not authenticated', async () => {
    const {
      app,
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    } = await setup();

    const { petId } = await createOwnerWithPet(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
      postPetForAdoption,
    );
    const { adopterToken } = await createAdopter(
      signUpUsecase,
      signInUsecase,
      completeSignUp,
    );

    const requestId = await placeRequest(app, petId, adopterToken);

    await request(app.getHttpServer())
      .patch(`/api/v1/adoption-requests/${requestId}/deny`)
      .expect(401);

    await app.close();
  });

  afterEach(async () => {
    await closeInMongodConnection();
  });
});
