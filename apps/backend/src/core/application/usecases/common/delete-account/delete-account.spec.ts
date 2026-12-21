import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import { userFactory } from '../../../../../../test/factories/user';
import { adoptionFactory } from '../../../../../../test/factories/adoption';
import DeleteAccount from './delete-account';
import SignUp from '../sign-up/sign-up';
import CompleteSignUp from '../complete-sign-up/complete-sign-up';
import PostPetForAdoption from '../../owner/post-pet-for-adoption/post-pet-for-adoption';
import RequestPetAdoption from '../../adopter/request-pet-adoption/request-pet-adoption';
import DenyAdoptionRequest from '../../owner/deny-adoption-request/deny-adoption-request';
import CancelAdoptionRequest from '../../adopter/cancel-adoption-request/cancel-adoption-request';
import SignIn from '../sign-in/sign-in';
import { PASSWORD_HASHER } from '../../../../domain/services/hasher.service';
import { Argon2Hasher } from '../../../../../auth/argon2-password-hasher';
import { TOKEN_SERVICE } from '../../../services/token.service';
import { STORAGE_PROVIDER } from '../../../services/storage-provider.service';
import { UserSession } from '../../../../domain/user-session/user-session';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';
import UserSessionRepository, {
  USER_SESSION_REPOSITORY,
} from '../../../repositories/user-session.repository';
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../../dao/adoption-request.dao';

const PASSWORD = 'Password123';

describe('DeleteAccount', () => {
  let app: INestApplication;
  let deleteAccount: DeleteAccount;
  let signIn: SignIn;
  let signUp: SignUp;
  let completeSignUp: CompleteSignUp;
  let postPetForAdoption: PostPetForAdoption;
  let requestPetAdoption: RequestPetAdoption;
  let denyAdoptionRequest: DenyAdoptionRequest;
  let cancelAdoptionRequest: CancelAdoptionRequest;
  let userRepository: UserRepository;
  let petRepository: PetRepository;
  let adoptionRequestRepository: AdoptionRequestRepository;
  let sessionRepository: UserSessionRepository;
  let adoptionRequestDao: AdoptionRequestDao;
  const storage = {
    getPresignedUrl: jest.fn(),
    getPresignedUrls: jest.fn(),
    deleteByUrls: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        SignUp,
        DeleteAccount,
        CompleteSignUp,
        PostPetForAdoption,
        RequestPetAdoption,
        DenyAdoptionRequest,
        CancelAdoptionRequest,
        SignIn,
        { provide: STORAGE_PROVIDER, useValue: storage },
        { provide: PASSWORD_HASHER, useClass: Argon2Hasher },
        {
          provide: TOKEN_SERVICE,
          useValue: {
            generateRefreshToken: jest.fn().mockResolvedValue('refresh'),
            generateAccessToken: jest.fn().mockResolvedValue('access'),
          },
        },
      ],
    }).compile();

    app = fixture.createNestApplication();
    deleteAccount = fixture.get(DeleteAccount);
    signIn = fixture.get(SignIn);
    signUp = fixture.get(SignUp);
    completeSignUp = fixture.get(CompleteSignUp);
    postPetForAdoption = fixture.get(PostPetForAdoption);
    requestPetAdoption = fixture.get(RequestPetAdoption);
    denyAdoptionRequest = fixture.get(DenyAdoptionRequest);
    cancelAdoptionRequest = fixture.get(CancelAdoptionRequest);
    userRepository = fixture.get(USER_REPOSITORY);
    petRepository = fixture.get(PET_REPOSITORY);
    adoptionRequestRepository = fixture.get(ADOPTION_REQUEST_REPOSITORY);
    sessionRepository = fixture.get(USER_SESSION_REPOSITORY);
    adoptionRequestDao = fixture.get(ADOPTION_REQUEST_DAO);

    await app.init();
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });

  const createUser = async (role: 'owner' | 'adopter', email?: string) => {
    const { id } = await signUp.execute({
      ...userFactory.build({
        password: PASSWORD,
        ...(email && { email }),
      }),
      acceptedTerms: true,
    });
    await completeSignUp.execute(id, { role });
    return id;
  };

  const postPet = (ownerId: string, photos: string[] = []) =>
    postPetForAdoption
      .execute(adoptionFactory.build({ photos }), ownerId)
      .then(({ id }) => id);

  const requestPet = (petId: string, adopterId: string) =>
    requestPetAdoption.execute({ petId }, adopterId).then(({ id }) => id);

  describe('when the password is wrong', () => {
    it('throws ForbiddenError and changes nothing', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId, ['http://s3/bucket/uploads/a.jpg']);
      const adopterId = await createUser('adopter');
      const requestId = await requestPet(petId, adopterId);
      await sessionRepository.store(UserSession.create(ownerId, 'token'));

      await expect(
        deleteAccount.execute({ userId: ownerId, password: 'nope' }),
      ).rejects.toThrow('Wrong password');

      expect((await userRepository.getById(ownerId)).deleted).toBe(false);
      expect(await petRepository.getById(petId)).not.toBeNull();
      expect((await adoptionRequestRepository.getById(requestId)).status).toBe(
        'pending',
      );
      expect(await sessionRepository.getByUserId(ownerId)).not.toBeNull();
      expect(storage.deleteByUrls).not.toHaveBeenCalled();
    });

    it('rejects a missing password the same way', async () => {
      const ownerId = await createUser('owner');

      await expect(
        deleteAccount.execute({ userId: ownerId, password: undefined }),
      ).rejects.toThrow('Wrong password');
    });
  });

  describe('when the user does not exist', () => {
    it('throws NotFoundError', async () => {
      await expect(
        deleteAccount.execute({ userId: 'invalid-id', password: PASSWORD }),
      ).rejects.toThrow('User not found');
    });
  });

  describe('when the account is already deleted', () => {
    it('throws NotFoundError', async () => {
      const adopterId = await createUser('adopter');
      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      await expect(
        deleteAccount.execute({ userId: adopterId, password: PASSWORD }),
      ).rejects.toThrow('User not found');
    });
  });

  describe('for any user', () => {
    it('anonymizes the user and keeps the row', async () => {
      const adopterId = await createUser('adopter');

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      const user = await userRepository.getById(adopterId);
      expect(user.deleted).toBe(true);
      expect(user.name).toBe('');
      expect(user.email).toBeUndefined();
      expect(user.phoneNumber).toBeUndefined();
      expect(user.photoUri).toBeUndefined();
      expect(user.location).toBeUndefined();
    });

    it('deletes every session', async () => {
      const adopterId = await createUser('adopter');
      const first = await sessionRepository.store(
        UserSession.create(adopterId, 'one'),
      );
      const second = await sessionRepository.store(
        UserSession.create(adopterId, 'two'),
      );

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      expect(await sessionRepository.getById(first)).toBeNull();
      expect(await sessionRepository.getById(second)).toBeNull();
    });

    it("leaves other users' sessions alone", async () => {
      const adopterId = await createUser('adopter');
      const otherId = await createUser('adopter');
      const otherSession = await sessionRepository.store(
        UserSession.create(otherId, 'other'),
      );

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      expect(await sessionRepository.getById(otherSession)).not.toBeNull();
    });

    it('frees the email for a new sign-up', async () => {
      const email = 'again@email.com';
      const adopterId = await createUser('adopter', email);

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      const { id } = await signUp.execute({
        ...userFactory.build({ email }),
        acceptedTerms: true,
      });

      expect((await userRepository.getById(id)).email).toBe(email);
    });

    it('can no longer sign in', async () => {
      const email = 'gone@email.com';
      const adopterId = await createUser('adopter', email);

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      await expect(
        signIn.execute({ email, password: PASSWORD }),
      ).rejects.toThrow('Wrong email or password');
    });

    it('does not let a missing email sign in as the deleted user', async () => {
      const adopterId = await createUser('adopter');

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      await expect(
        signIn.execute({ email: undefined, password: '' }),
      ).rejects.toThrow('Wrong email or password');
    });
  });

  describe('when the user is an owner', () => {
    it('denies pending requests with pet_removed and removes their pets', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId);
      const adopterId = await createUser('adopter');
      const requestId = await requestPet(petId, adopterId);

      await deleteAccount.execute({ userId: ownerId, password: PASSWORD });

      const request = await adoptionRequestRepository.getById(requestId);
      expect(request.status).toBe('denied');
      expect(request.denialReason).toBe('pet_removed');
      expect(await petRepository.getById(petId)).toBeNull();
    });

    it('leaves finished requests as they were', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId);
      const deniedAdopter = await createUser('adopter');
      const deniedId = await requestPet(petId, deniedAdopter);
      await denyAdoptionRequest.execute({ requestId: deniedId }, ownerId);
      const cancelledAdopter = await createUser('adopter');
      const cancelledId = await requestPet(petId, cancelledAdopter);
      await cancelAdoptionRequest.execute(
        { requestId: cancelledId },
        cancelledAdopter,
      );

      await deleteAccount.execute({ userId: ownerId, password: PASSWORD });

      const denied = await adoptionRequestRepository.getById(deniedId);
      expect(denied.status).toBe('denied');
      expect(denied.denialReason).toBe('rejected_by_owner');
      expect(
        (await adoptionRequestRepository.getById(cancelledId)).status,
      ).toBe('cancelled');
    });

    it('deletes the photos of all their pets from storage', async () => {
      const ownerId = await createUser('owner');
      await postPet(ownerId, [
        'http://s3/uploads/1.jpg',
        'http://s3/uploads/2.jpg',
      ]);
      await postPet(ownerId, ['http://s3/uploads/3.jpg']);
      const otherOwnerId = await createUser('owner');
      await postPet(otherOwnerId, ['http://s3/uploads/not-mine.jpg']);

      await deleteAccount.execute({ userId: ownerId, password: PASSWORD });

      expect(storage.deleteByUrls).toHaveBeenCalledTimes(1);
      expect([...storage.deleteByUrls.mock.calls[0][0]].sort()).toEqual([
        'http://s3/uploads/1.jpg',
        'http://s3/uploads/2.jpg',
        'http://s3/uploads/3.jpg',
      ]);
    });

    it("does not touch another owner's pets", async () => {
      const ownerId = await createUser('owner');
      const otherOwnerId = await createUser('owner');
      const otherPetId = await postPet(otherOwnerId);

      await deleteAccount.execute({ userId: ownerId, password: PASSWORD });

      expect(await petRepository.getById(otherPetId)).not.toBeNull();
    });
  });

  describe('when the user is an adopter', () => {
    it('cancels their pending requests', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId);
      const adopterId = await createUser('adopter');
      const requestId = await requestPet(petId, adopterId);

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      const request = await adoptionRequestRepository.getById(requestId);
      expect(request.status).toBe('cancelled');
      expect(request.denialReason).toBeNull();
    });

    it('keeps finished requests and the pets', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId);
      const adopterId = await createUser('adopter');
      const requestId = await requestPet(petId, adopterId);
      await denyAdoptionRequest.execute({ requestId }, ownerId);

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      const request = await adoptionRequestRepository.getById(requestId);
      expect(request.status).toBe('denied');
      expect(await petRepository.getById(petId)).not.toBeNull();
      expect(storage.deleteByUrls).not.toHaveBeenCalled();
    });

    it('shows the owner a deleted adopter instead of failing', async () => {
      const ownerId = await createUser('owner');
      const petId = await postPet(ownerId);
      const adopterId = await createUser('adopter');
      await requestPet(petId, adopterId);

      await deleteAccount.execute({ userId: adopterId, password: PASSWORD });

      const [request] = await adoptionRequestDao.getByOwner(ownerId);
      expect(request.adopter).toEqual({
        id: adopterId,
        name: '',
        deleted: true,
      });
      expect(request.pet.owner.deleted).toBe(false);
    });
  });
});
