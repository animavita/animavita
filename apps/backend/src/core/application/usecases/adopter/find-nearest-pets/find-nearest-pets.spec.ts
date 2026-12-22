import FindNearestPets from './find-nearest-pets';
import { PetDao } from '../../../dao/pet.dao';
import { AdoptionRequestDao } from '../../../dao/adoption-request.dao';
import { ReportDao } from '../../../dao/report.dao';
import UserRepository from '../../../repositories/user.repository';
import { User } from '../../../../domain/user/user';

describe('FindNearestPets', () => {
  const location = { latitude: -23.55, longitude: -46.63 };
  let petDao: jest.Mocked<PetDao>;
  let findNearestPets: FindNearestPets;

  beforeEach(() => {
    petDao = { findNearest: jest.fn().mockResolvedValue([]) } as any;
    const userRepository = {
      getById: jest
        .fn()
        .mockResolvedValue({ id: 'adopter-1', location } as User),
    } as unknown as UserRepository;
    const adoptionRequestDao = {
      getRequestedPetIds: jest.fn().mockResolvedValue(['requested-pet']),
    } as unknown as AdoptionRequestDao;
    const reportDao: ReportDao = {
      getReportedPetIds: jest.fn().mockResolvedValue(['reported-pet']),
    };

    findNearestPets = new FindNearestPets(
      petDao,
      userRepository,
      adoptionRequestDao,
      reportDao,
    );
  });

  it('leaves out pets the adopter has requested or reported', async () => {
    await findNearestPets.execute({ radius: 1, adopterId: 'adopter-1' });

    expect(petDao.findNearest).toHaveBeenCalledWith(
      expect.objectContaining({
        excludePetIds: ['requested-pet', 'reported-pet'],
      }),
    );
  });
});
