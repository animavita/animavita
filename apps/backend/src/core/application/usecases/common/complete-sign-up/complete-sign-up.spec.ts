import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import CompleteSignUp from './complete-sign-up';
import SignUp from '../sign-up/sign-up';
import { PASSWORD_HASHER } from '../../../../domain/services/hasher.service';
import { Argon2Hasher } from '../../../../../auth/argon2-password-hasher';
import { userFactory } from '../../../../../../test/factories/user';
import { UserRoles } from '../../../../domain/role/role';
import { TERMS_VERSION } from '../../../../domain/user/terms';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';

const testUser = userFactory.build();

describe('CompleteSignUp', () => {
  let app: INestApplication;
  let completeSignUp: CompleteSignUp;
  let signUp: SignUp;
  let userRepository: UserRepository;

  beforeEach(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        SignUp,
        CompleteSignUp,
        { provide: PASSWORD_HASHER, useClass: Argon2Hasher },
      ],
    }).compile();

    app = fixture.createNestApplication();
    signUp = fixture.get(SignUp);
    completeSignUp = fixture.get<CompleteSignUp>(CompleteSignUp);
    userRepository = fixture.get<UserRepository>(USER_REPOSITORY);

    await app.init();
  });

  describe('when completing sign up with location and role', () => {
    it('updates user with location and role', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const input = {
        location: {
          latitude: 40.75783,
          longitude: -73.98911,
        },
        role: UserRoles.Owner,
      };

      const result = await completeSignUp.execute(createdUser.id, input);

      expect(result.location).toEqual(input.location);
      expect(result.role).toBe(UserRoles.Owner);
    });
  });

  describe('when completing sign up with only location', () => {
    it('updates user with location only', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const input = {
        location: {
          latitude: 40.75783,
          longitude: -73.98911,
        },
      };

      const result = await completeSignUp.execute(createdUser.id, input);

      expect(result.location).toEqual(input.location);
      expect(result.role).toBeUndefined();
    });
  });

  describe('when completing sign up with only role', () => {
    it('updates user with role only', async () => {
      const createdUser = await signUp.execute({
        ...userFactory.build({ location: undefined }),
        acceptedTerms: true,
      });

      const input = {
        role: UserRoles.Adopter,
      };

      const result = await completeSignUp.execute(createdUser.id, input);

      expect(result.location).toBeUndefined();
      expect(result.role).toBe(UserRoles.Adopter);
    });
  });

  describe('when trying to assign admin role', () => {
    it('throws an error', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const input = {
        role: UserRoles.Admin,
      };

      await expect(
        completeSignUp.execute(createdUser.id, input),
      ).rejects.toThrowError('Cannot assign admin role to user');
    });
  });

  describe('when completing sign up with phone number', () => {
    it('updates user with phone number', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const input = {
        phoneNumber: '+1234567890',
      };

      const result = await completeSignUp.execute(createdUser.id, input);

      expect(result.phoneNumber).toBe('+1234567890');
    });
  });

  describe('when completing sign up with location, role, and phone number', () => {
    it('updates user with all fields', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const input = {
        location: {
          latitude: 40.75783,
          longitude: -73.98911,
        },
        role: UserRoles.Owner,
        phoneNumber: '+1234567890',
      };

      const result = await completeSignUp.execute(createdUser.id, input);

      expect(result.location).toEqual(input.location);
      expect(result.role).toBe(UserRoles.Owner);
      expect(result.phoneNumber).toBe('+1234567890');
    });
  });

  describe('when the user accepted the terms at sign up', () => {
    it('keeps when and which version on the user', async () => {
      const createdUser = await signUp.execute({
        ...testUser,
        acceptedTerms: true,
      });

      const user = await userRepository.getById(createdUser.id);

      expect(user.termsAcceptedAt).toBeInstanceOf(Date);
      expect(user.termsVersion).toBe(TERMS_VERSION);
    });
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });
});
