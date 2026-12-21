import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import { userFactory } from '../../../../../../test/factories/user';
import SignUp from './sign-up';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import {
  PASSWORD_HASHER,
  HasherService,
} from '../../../../domain/services/hasher.service';
import { Argon2Hasher } from '../../../../../auth/argon2-password-hasher';
import { TERMS_VERSION } from '../../../../domain/user/terms';
import { ConflictError, EntityError } from '../../../../domain/errors';

// integration tests
describe('SignUp', () => {
  let app: INestApplication;
  let signUp: SignUp;
  let userRepository: UserRepository;
  let hasher: HasherService;

  beforeEach(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        SignUp,
        {
          provide: PASSWORD_HASHER,
          useClass: Argon2Hasher,
        },
      ],
    }).compile();

    app = fixture.createNestApplication();
    signUp = fixture.get(SignUp);
    userRepository = fixture.get<UserRepository>(USER_REPOSITORY);
    hasher = fixture.get<HasherService>(PASSWORD_HASHER);

    await app.init();
  });

  describe('when the user accepts the terms', () => {
    it('stores the user and returns its id', async () => {
      const data = userFactory.build();
      const before = Date.now();

      const { id } = await signUp.execute({ ...data, acceptedTerms: true });

      const stored = await userRepository.getById(id);

      expect(stored).not.toBeNull();
      expect(stored.name).toBe(data.name);
      expect(stored.email).toBe(data.email);
      expect(stored.phoneNumber.getValue()).toBe(data.phoneNumber);
      expect(stored.location).toEqual(data.location);
      expect(stored.photoUri).toBe(data.photoUri);
      expect(stored.termsVersion).toBe(TERMS_VERSION);
      expect(stored.termsAcceptedAt).toBeInstanceOf(Date);
      expect(stored.termsAcceptedAt.getTime()).toBeGreaterThanOrEqual(before);
    });

    it('stores the password hashed, never in plain text', async () => {
      const data = userFactory.build();

      const { id } = await signUp.execute({ ...data, acceptedTerms: true });

      const stored = await userRepository.getById(id);

      expect(stored.passwordHash).not.toBe(data.password);
      expect(await stored.verifyPassword(data.password, hasher)).toBe(true);
    });
  });

  describe('when the terms are not accepted', () => {
    it('throws an entity error and stores nothing', async () => {
      const data = userFactory.build();

      await expect(
        signUp.execute({ ...data, acceptedTerms: false }),
      ).rejects.toThrowError(EntityError);
      await expect(
        signUp.execute({ ...data, acceptedTerms: false }),
      ).rejects.toThrowError('The terms must be accepted');
      expect(await userRepository.getByEmail(data.email)).toBeNull();
    });
  });

  describe('when the email is already taken', () => {
    it('throws a conflict error', async () => {
      const data = userFactory.build();
      await signUp.execute({ ...data, acceptedTerms: true });

      await expect(
        signUp.execute({
          ...userFactory.build({ email: data.email }),
          acceptedTerms: true,
        }),
      ).rejects.toThrowError(ConflictError);
    });
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });
});
