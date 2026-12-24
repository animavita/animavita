import UserRepository from '../../core/application/repositories/user.repository';
import { InjectModel } from '@nestjs/mongoose';
import { MongoUser, UserDocument } from '../mongo/schemas/user.schema';
import { AnyKeys, isValidObjectId, Model } from 'mongoose';
import { User } from '../../core/domain/user/user';
import { Email } from '../../core/domain/email/email';
import Location from '../../core/domain/location/location';
import { DatabaseError } from '../../core/application/errors/database-error';
import { UserRole } from '../../core/domain/role/role';
import { UserPhoneNumber } from '../../core/domain/phone-number/phone-number';

export class MongoUserRepository implements UserRepository {
  constructor(
    @InjectModel(MongoUser.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  private _mapToUser(document: UserDocument): User {
    const base = {
      id: document.id,
      password: document.password,
      name: document.name,
      phoneNumber: document.phoneNumber
        ? UserPhoneNumber.create(document.phoneNumber)
        : undefined,
      photoUri: document.photoUri,
      termsAcceptedAt: document.termsAcceptedAt,
      termsVersion: document.termsVersion,
      role: document.role ? UserRole.create(document.role) : undefined,
      location: document.location
        ? new Location(
            document.location.coordinates[0],
            document.location.coordinates[1],
          )
        : undefined,
    };

    return document.deleted
      ? User.create({ ...base, deleted: true })
      : User.create({ ...base, email: Email.create(document.email) });
  }

  async getById(id: string): Promise<User> {
    if (!isValidObjectId(id)) {
      return null;
    }

    const document = await this.userModel.findById(id);

    if (!document) return null;

    return this._mapToUser(document);
  }

  async getByEmail(email: string): Promise<User> {
    if (!email) return null;

    const document = await this.userModel.findOne({ email });

    if (!document) return null;

    return this._mapToUser(document);
  }

  async store(user: User): Promise<{ id: string }> {
    try {
      if (!user.id) {
        return await this._create(user);
      }

      const optionalData: AnyKeys<UserDocument> = {};

      if (user.location) {
        optionalData.location = {
          type: 'Point',
          coordinates: [user.location.longitude, user.location.latitude],
        };
      }

      if (user.role) {
        optionalData.role = user.role.getValue();
      }

      if (user.deleted) {
        await this.userModel.findOneAndUpdate(
          { _id: user.id },
          {
            $set: { deleted: true, name: '' },
            $unset: {
              email: '',
              password: '',
              phoneNumber: '',
              photoUri: '',
              location: '',
            },
          },
        );
        return { id: user.id };
      }

      await this.userModel.findOneAndUpdate(
        { _id: user.id },
        {
          $set: {
            phoneNumber: user.phoneNumber ? user.phoneNumber.getValue() : null,
            ...optionalData,
          },
        },
        { new: true },
      );

      return { id: user.id };
    } catch (error) {
      throw new DatabaseError('Failed to store user');
    }
  }

  private async _create(user: User): Promise<{ id: string }> {
    const document = await this.userModel.create({
      name: user.name,
      email: user.email,
      password: user.passwordHash,
      phoneNumber: user.phoneNumber ? user.phoneNumber.getValue() : undefined,
      photoUri: user.photoUri,
      role: user.role ? user.role.getValue() : undefined,
      location: user.location
        ? {
            type: 'Point',
            coordinates: [user.location.longitude, user.location.latitude],
          }
        : undefined,
      termsAcceptedAt: user.termsAcceptedAt,
      termsVersion: user.termsVersion,
    });

    return { id: document.id };
  }
}
