import { faker } from '@faker-js/faker';
import { User } from './user';
import { HasherService } from '../services/hasher.service';
import { Email } from '../email/email';
import Location from '../location/location';
import { UserRole, UserRoles } from '../role/role';
import { UserPhoneNumber } from '../phone-number/phone-number';

const attributes = {
  id: faker.string.uuid(),
  name: faker.person.firstName(),
  email: Email.create(faker.internet.email()),
  password: faker.internet.password(),
  photoUri: faker.internet.avatar(),
  phoneNumber: UserPhoneNumber.create('+1234567890'),
  location: new Location(faker.location.longitude(), faker.location.latitude()),
};

describe('User Entity', () => {
  it('creates a valid user object', () => {
    const user = User.create(attributes);

    expect(user.id).toBe(attributes.id);
    expect(user.name).toBe(attributes.name);
    expect(user.email).toBe(attributes.email.getValue());
    expect(user.photoUri).toBe(attributes.photoUri);
    expect(user.phoneNumber).toBe(attributes.phoneNumber);
    expect(user.location).toStrictEqual(attributes.location.getValue());
  });

  describe('verifyPassword', () => {
    const hasher: HasherService = {
      compare: jest.fn((plainText) => {
        return Promise.resolve(plainText === 'correct-password');
      }),
      encrypt: jest.fn(),
    };

    beforeEach(jest.clearAllMocks);

    it('returns true for a valid password', async () => {
      const user = User.create(attributes);
      const result = await user.verifyPassword('correct-password', hasher);

      expect(hasher.compare).toHaveBeenCalledTimes(1);
      expect(result).toBe(true);
    });

    it('returns false for an invalid password', async () => {
      const user = User.create(attributes);
      const result = await user.verifyPassword('wrong-password', hasher);

      expect(hasher.compare).toHaveBeenCalledTimes(1);
      expect(result).toBe(false);
    });
  });

  describe('assignRole', () => {
    it('assigns a valid role to user without existing role', () => {
      const user = User.create(attributes);
      const role = UserRole.create(UserRoles.Owner);

      user.assignRole(role);

      expect(user.role).toBe(role);
    });

    it('throws error when trying to assign role to user that already has one', () => {
      const roleAttributes = {
        ...attributes,
        role: UserRole.create(UserRoles.Adopter),
      };
      const user = User.create(roleAttributes);
      const newRole = UserRole.create(UserRoles.Owner);

      expect(() => user.assignRole(newRole)).toThrowError(
        'Role can only be assigned once',
      );
    });

    it('throws error when trying to assign admin role', () => {
      const user = User.create(attributes);
      const adminRole = UserRole.create(UserRoles.Admin);

      expect(() => user.assignRole(adminRole)).toThrowError(
        'Cannot assign admin role to user',
      );
    });
  });

  describe('updatePhoneNumber', () => {
    it('updates phone number for user without existing phone number', () => {
      const userWithoutPhone = User.create({
        ...attributes,
        phoneNumber: undefined,
      });
      const phoneNumber = UserPhoneNumber.create('+1987654321');

      userWithoutPhone.updatePhoneNumber(phoneNumber);

      expect(userWithoutPhone.phoneNumber).toBe(phoneNumber);
    });

    it('updates phone number for user with existing phone number', () => {
      const user = User.create(attributes);
      const newPhoneNumber = UserPhoneNumber.create('+1987654321');

      user.updatePhoneNumber(newPhoneNumber);

      expect(user.phoneNumber).toBe(newPhoneNumber);
    });
  });

  describe('anonymize', () => {
    const anonymizable = () =>
      User.create({ ...attributes, role: UserRole.create(UserRoles.Owner) });

    it('clears every personal field and marks the user deleted', () => {
      const user = anonymizable();

      user.anonymize();

      expect(user.deleted).toBe(true);
      expect(user.name).toBe('');
      expect(user.email).toBeUndefined();
      expect(user.phoneNumber).toBeUndefined();
      expect(user.photoUri).toBeUndefined();
      expect(user.location).toBeUndefined();
    });

    it('can no longer pass a password check', async () => {
      const hasher: HasherService = {
        compare: jest.fn((_plain, hashed) => Promise.resolve(!!hashed)),
        encrypt: jest.fn(),
      };
      const user = anonymizable();

      user.anonymize();

      await expect(user.verifyPassword('anything', hasher)).resolves.toBe(
        false,
      );
    });

    it('keeps the role, so finished requests still make sense', () => {
      const user = anonymizable();

      user.anonymize();

      expect(user.role.isOwner).toBe(true);
    });

    it('is not deleted until anonymized', () => {
      expect(User.create(attributes).deleted).toBe(false);
    });
  });

  describe('role getters', () => {
    it('are false for a user without a role', () => {
      const user = User.create(attributes);

      expect(user.isOwner).toBe(false);
      expect(user.isAdopter).toBe(false);
    });

    it('reflect the assigned role', () => {
      const owner = User.create({
        ...attributes,
        role: UserRole.create(UserRoles.Owner),
      });
      const adopter = User.create({
        ...attributes,
        role: UserRole.create(UserRoles.Adopter),
      });

      expect([owner.isOwner, owner.isAdopter]).toEqual([true, false]);
      expect([adopter.isOwner, adopter.isAdopter]).toEqual([false, true]);
    });
  });
});
