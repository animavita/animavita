import { Inject, Injectable } from '@nestjs/common';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import {
  PASSWORD_HASHER,
  HasherService,
} from '../../../../domain/services/hasher.service';
import { User } from '../../../../domain/user/user';
import { Email } from '../../../../domain/email/email';
import Location from '../../../../domain/location/location';
import { UserPhoneNumber } from '../../../../domain/phone-number/phone-number';
import { TERMS_VERSION } from '../../../../domain/user/terms';
import { ConflictError, EntityError } from '../../../../domain/errors';

export type Input = {
  name: string;
  email: string;
  password: string;
  acceptedTerms: boolean;
  phoneNumber?: string;
  photoUri?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
};

@Injectable()
export default class SignUp {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: HasherService,
  ) {}

  async execute(input: Input): Promise<Output> {
    if (input.acceptedTerms !== true) {
      throw new EntityError('The terms must be accepted');
    }

    const email = Email.create(input.email);

    if (await this.userRepository.getByEmail(email.getValue())) {
      throw new ConflictError('Email already taken');
    }

    const user = User.create({
      name: input.name,
      email,
      password: await this.hasher.encrypt(input.password),
      phoneNumber: input.phoneNumber
        ? UserPhoneNumber.create(input.phoneNumber)
        : undefined,
      photoUri: input.photoUri,
      location: input.location
        ? new Location(input.location.longitude, input.location.latitude)
        : undefined,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
    });

    return this.userRepository.store(user);
  }
}

export type Output = {
  id: string;
};
