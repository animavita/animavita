import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import { user1Mock, user2Mock } from '../../../../../../test/mocks/adoptions';
import PostPetForAdoption from '../post-pet-for-adoption/post-pet-for-adoption';
import SignUp from '../../common/sign-up/sign-up';
import { PASSWORD_HASHER } from '../../../../domain/services/hasher.service';
import { Argon2Hasher } from '../../../../../auth/argon2-password-hasher';
import GetPet from '../get-pet/get-pet';
import UpdatePostedPet from './update-posted-pet';
import { adoptionFactory as petFactory } from '../../../../../../test/factories/adoption';
import { UserType } from '@animavita/types';
import CompleteSignUp from '../../common/complete-sign-up/complete-sign-up';

// integration tests
describe('UpdatePostedPet', () => {
  let app: INestApplication;
  let postPetForAdoption: PostPetForAdoption;
  let updatePostedPet: UpdatePostedPet;
  let completeSignUp: CompleteSignUp;
  let getPet: GetPet;
  let signUp: SignUp;

  const createOwner = async (user: UserType) => {
    const created = await signUp.execute({ ...user, acceptedTerms: true });
    await completeSignUp.execute(created.id, {
      role: 'owner',
    });
    return created;
  };

  beforeEach(async () => {
    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        SignUp,
        PostPetForAdoption,
        UpdatePostedPet,
        GetPet,
        CompleteSignUp,
        { provide: PASSWORD_HASHER, useClass: Argon2Hasher },
      ],
    }).compile();

    app = fixture.createNestApplication();
    signUp = fixture.get<SignUp>(SignUp);
    postPetForAdoption = fixture.get<PostPetForAdoption>(PostPetForAdoption);
    updatePostedPet = fixture.get<UpdatePostedPet>(UpdatePostedPet);
    completeSignUp = fixture.get<CompleteSignUp>(CompleteSignUp);
    getPet = fixture.get<GetPet>(GetPet);

    await app.init();
  });

  describe('when the user is the pet owner', () => {
    let petId: string;
    let ownerId: string;

    beforeEach(async () => {
      const user = await createOwner(user1Mock);
      ownerId = user.id;
      const input = petFactory.build();
      const { id } = await postPetForAdoption.execute(input, ownerId);
      petId = id;
    });

    it('updates the pet data', async () => {
      await updatePostedPet.execute({ id: petId, name: 'Alf' }, ownerId);

      const pet = await getPet.execute(petId);

      expect(pet.name).toBe('Alf');
    });
  });

  describe('when the user is not the pet owner', () => {
    let petId: string;

    beforeEach(async () => {
      const owner1 = await createOwner(user1Mock);

      const input = petFactory.build();
      const { id } = await postPetForAdoption.execute(input, owner1.id);
      petId = id;
    });

    it('throws a unauthorized error', async () => {
      const owner2 = await createOwner(user2Mock);

      await expect(
        updatePostedPet.execute({ id: petId, name: 'Simba' }, owner2.id),
      ).rejects.toThrowError("You're not authorized to update this pet");
    });
  });

  describe('when the pet has not been posted', () => {
    it('throws a not found error', async () => {
      const owner1 = await createOwner(user1Mock);

      await expect(
        updatePostedPet.execute(
          { id: '678cf57a89333cd9e22567db', name: 'Alf' },
          owner1.id,
        ),
      ).rejects.toThrowError('Pet not found');
    });
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });
});
