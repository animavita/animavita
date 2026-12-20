import { Inject, Injectable } from '@nestjs/common';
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
  STORAGE_PROVIDER,
  StorageProvider,
} from '../../../services/storage-provider.service';
import {
  PASSWORD_HASHER,
  HasherService,
} from '../../../../domain/services/hasher.service';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import { User } from '../../../../domain/user/user';

export type DeleteAccountInput = {
  userId: string;
  password: string;
};

@Injectable()
export default class DeleteAccount {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
    @Inject(ADOPTION_REQUEST_REPOSITORY)
    private readonly adoptionRequestRepository: AdoptionRequestRepository,
    @Inject(USER_SESSION_REPOSITORY)
    private readonly sessionRepository: UserSessionRepository,
    @Inject(STORAGE_PROVIDER) private readonly storage: StorageProvider,
    @Inject(PASSWORD_HASHER) private readonly hasher: HasherService,
  ) {}

  async execute({ userId, password }: DeleteAccountInput) {
    const user = await this.userRepository.getById(userId);

    if (!user || user.deleted) {
      throw new NotFoundError('User not found');
    }

    if (!password || !(await user.verifyPassword(password, this.hasher))) {
      throw new UnauthorizedError('Wrong password');
    }

    if (user.isOwner) {
      await this.removeOwnerPets(user);
    }

    if (user.isAdopter) {
      await this.cancelPendingRequests(user);
    }

    await this.sessionRepository.deleteAllByUserId(user.id);

    user.anonymize();
    await this.userRepository.store(user);
  }

  private async removeOwnerPets(owner: User) {
    const pets = await this.petRepository.getByOwnerId(owner.id);

    await this.storage.deleteByUrls(pets.flatMap((pet) => pet.photos));

    const pending = await this.adoptionRequestRepository.getPendingByPets(
      pets.map((pet) => pet.id),
    );

    for (const request of pending) {
      request.deny('pet_removed');
      await this.adoptionRequestRepository.store(request);
    }

    for (const pet of pets) {
      await this.petRepository.remove(pet.id);
    }
  }

  private async cancelPendingRequests(adopter: User) {
    const pending = await this.adoptionRequestRepository.getPendingByAdopter(
      adopter.id,
    );

    for (const request of pending) {
      request.cancel();
      await this.adoptionRequestRepository.store(request);
    }
  }
}
