import { Inject, Injectable } from '@nestjs/common';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import { PET_DAO, PetDao } from '../../../dao/pet.dao';
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../../dao/adoption-request.dao';

type Input = {
  radius: number;
  adopterId: string;
};

@Injectable()
export default class FindNearestPets {
  constructor(
    @Inject(PET_DAO) private readonly petDAO: PetDao,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(ADOPTION_REQUEST_DAO)
    private readonly adoptionRequestDao: AdoptionRequestDao,
  ) {}

  async execute(input: Input) {
    const adopter = await this.userRepository.getById(input.adopterId);

    if (!adopter.location) return [];

    const excludePetIds = await this.adoptionRequestDao.getRequestedPetIds(
      input.adopterId,
      { includeReportedPets: true },
    );

    const pets = await this.petDAO.findNearest({
      radius: input.radius,
      adopterId: adopter.id,
      coordinates: adopter.location,
      excludePetIds,
    });

    return pets;
  }
}
