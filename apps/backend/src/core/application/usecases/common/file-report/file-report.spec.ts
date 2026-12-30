import { INestApplication, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../../../../test/utils/in-memory-mongo';
import { userFactory } from '../../../../../../test/factories/user';
import { adoptionFactory } from '../../../../../../test/factories/adoption';
import { UserService } from '../../../../../user/user.service';
import FileReport, { MODERATION_INBOX } from './file-report';
import { ReportTarget } from '../../../../domain/report/report';
import CompleteSignUp from '../complete-sign-up/complete-sign-up';
import PostPetForAdoption from '../../owner/post-pet-for-adoption/post-pet-for-adoption';
import RequestPetAdoption from '../../adopter/request-pet-adoption/request-pet-adoption';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../../dao/adoption-request.dao';
import { EMAIL_SERVICE, EmailService } from '../../../services/email.service';
import {
  ConflictError,
  EntityError,
  ForbiddenError,
  NotFoundError,
} from '../../../../domain/errors';

describe('FileReport', () => {
  let app: INestApplication;
  let fileReport: FileReport;
  let userService: UserService;
  let completeSignUp: CompleteSignUp;
  let postPetForAdoption: PostPetForAdoption;
  let requestPetAdoption: RequestPetAdoption;
  let userRepository: UserRepository;
  let reportRepository: ReportRepository;
  let adoptionRequestDao: AdoptionRequestDao;
  let emailService: jest.Mocked<EmailService>;

  const reportedPetIds = (adopterId: string) =>
    adoptionRequestDao.getRequestedPetIds(adopterId, {
      includeReportedPets: true,
    });

  const isReported = async (reporterId: string, target: ReportTarget) =>
    !!(await reportRepository.getByReporterAndTarget(reporterId, target));

  beforeEach(async () => {
    emailService = { send: jest.fn().mockResolvedValue(undefined) };

    const fixture: TestingModule = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
      providers: [
        UserService,
        FileReport,
        CompleteSignUp,
        PostPetForAdoption,
        RequestPetAdoption,
        { provide: EMAIL_SERVICE, useValue: emailService },
      ],
    }).compile();

    app = fixture.createNestApplication();
    fileReport = fixture.get(FileReport);
    userService = fixture.get(UserService);
    completeSignUp = fixture.get(CompleteSignUp);
    postPetForAdoption = fixture.get(PostPetForAdoption);
    requestPetAdoption = fixture.get(RequestPetAdoption);
    userRepository = fixture.get(USER_REPOSITORY);
    reportRepository = fixture.get(REPORT_REPOSITORY);
    adoptionRequestDao = fixture.get(ADOPTION_REQUEST_DAO);

    await app.init();
  });

  afterEach(async () => {
    await app.close();
    await closeInMongodConnection();
  });

  const createUser = async (role: 'owner' | 'adopter', email: string) => {
    const { id } = await userService.create(userFactory.build({ email }));
    await completeSignUp.execute(id, { role });
    return id;
  };

  const createOwnerWithPet = async () => {
    const ownerId = await createUser('owner', 'owner@test.com');
    const { id: petId } = await postPetForAdoption.execute(
      adoptionFactory.build({ name: 'Rex' }),
      ownerId,
    );
    return { ownerId, petId };
  };

  const createRequest = async () => {
    const { ownerId, petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');
    await requestPetAdoption.execute({ petId }, adopterId);
    return { ownerId, petId, adopterId };
  };

  const sentEmail = () => emailService.send.mock.calls[0][0];

  describe('reporting a pet', () => {
    it('stores the report and emails it to moderation', async () => {
      const { ownerId, petId } = await createOwnerWithPet();
      const adopterId = await createUser('adopter', 'adopter@test.com');

      const { id } = await fileReport.execute(
        {
          target: { type: 'pet', id: petId },
          reason: 'selling_or_asking_money',
          comment: 'Asked for a deposit',
        },
        adopterId,
      );

      expect(await isReported(adopterId, { type: 'pet', id: petId })).toBe(
        true,
      );
      expect(emailService.send).toHaveBeenCalledTimes(1);
      expect(sentEmail().to).toBe(MODERATION_INBOX);
      expect(sentEmail().subject).toBe(
        '[Report] selling_or_asking_money — Pet Rex',
      );
      [
        `Report: ${id}`,
        'Reason: selling_or_asking_money',
        'Comment: Asked for a deposit',
        `(${adopterId}) <adopter@test.com>`,
        `Target: Pet Rex (${petId})`,
        `(${ownerId}) <owner@test.com>`,
      ].forEach((line) => expect(sentEmail().text).toContain(line));
    });

    it('is forbidden for an owner', async () => {
      const { petId } = await createOwnerWithPet();
      const otherOwnerId = await createUser('owner', 'other@test.com');

      await expect(
        fileReport.execute(
          { target: { type: 'pet', id: petId }, reason: 'other' },
          otherOwnerId,
        ),
      ).rejects.toThrow(ForbiddenError);
    });

    it('is not found when the pet does not exist', async () => {
      const adopterId = await createUser('adopter', 'adopter@test.com');

      await expect(
        fileReport.execute(
          {
            target: { type: 'pet', id: '507f1f77bcf86cd799439011' },
            reason: 'other',
          },
          adopterId,
        ),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('reporting a user', () => {
    it('lets an owner report an adopter who requested their pet', async () => {
      const { ownerId, adopterId } = await createRequest();

      await fileReport.execute(
        {
          target: { type: 'user', id: adopterId },
          reason: 'offensive_behaviour',
        },
        ownerId,
      );

      expect(sentEmail().subject).toContain('[Report] offensive_behaviour');
      expect(sentEmail().text).toMatch(
        new RegExp(`Target: User .* \\(${adopterId}\\) <adopter@test.com>`),
      );
    });

    it('lets an adopter report an owner they have no adoption request with', async () => {
      const { ownerId } = await createOwnerWithPet();
      const strangerId = await createUser('adopter', 'stranger@test.com');

      await fileReport.execute(
        { target: { type: 'user', id: ownerId }, reason: 'other' },
        strangerId,
      );

      expect(
        await isReported(strangerId, {
          type: 'user',
          id: ownerId,
        }),
      ).toBe(true);
    });

    it('rejects a user reporting themselves with their id in uppercase', async () => {
      const adopterId = await createUser('adopter', 'adopter@test.com');

      await expect(
        fileReport.execute(
          {
            target: { type: 'user', id: adopterId.toUpperCase() },
            reason: 'other',
          },
          adopterId,
        ),
      ).rejects.toThrow(EntityError);
    });

    it('is forbidden once the user deleted their account', async () => {
      const { ownerId, adopterId } = await createRequest();
      const adopter = await userRepository.getById(adopterId);
      adopter.anonymize();
      await userRepository.store(adopter);

      await expect(
        fileReport.execute(
          { target: { type: 'user', id: adopterId }, reason: 'other' },
          ownerId,
        ),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  it('is a conflict to report the same target twice, and stores nothing new', async () => {
    const { petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');
    const report = {
      target: { type: 'pet' as const, id: petId },
      reason: 'other' as const,
    };
    await fileReport.execute(report, adopterId);

    await expect(fileReport.execute(report, adopterId)).rejects.toThrow(
      ConflictError,
    );
    expect(await reportedPetIds(adopterId)).toEqual([petId]);
    expect(emailService.send).toHaveBeenCalledTimes(1);
  });

  it('is a conflict to report the same pet again with its id in uppercase', async () => {
    const { petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');
    await fileReport.execute(
      { target: { type: 'pet', id: petId }, reason: 'other' },
      adopterId,
    );

    await expect(
      fileReport.execute(
        { target: { type: 'pet', id: petId.toUpperCase() }, reason: 'other' },
        adopterId,
      ),
    ).rejects.toThrow(ConflictError);
  });

  it('keeps line breaks in the name out of the email subject', async () => {
    const ownerId = await createUser('owner', 'owner@test.com');
    const { id: petId } = await postPetForAdoption.execute(
      adoptionFactory.build({ name: 'Rex\r\nBcc: someone' }),
      ownerId,
    );
    const adopterId = await createUser('adopter', 'adopter@test.com');

    await fileReport.execute(
      { target: { type: 'pet', id: petId }, reason: 'other' },
      adopterId,
    );

    expect(sentEmail().subject).toBe('[Report] other — Pet Rex Bcc: someone');
  });

  it('does not wait for the email before answering', async () => {
    const { petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');
    emailService.send.mockReturnValue(new Promise(() => undefined));

    await fileReport.execute(
      { target: { type: 'pet', id: petId }, reason: 'other' },
      adopterId,
    );

    expect(await isReported(adopterId, { type: 'pet', id: petId })).toBe(true);
  });

  it('keeps the report when the email fails', async () => {
    const { petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');
    emailService.send.mockRejectedValue(new Error('Resend is down'));
    const logError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await fileReport.execute(
      { target: { type: 'pet', id: petId }, reason: 'other' },
      adopterId,
    );

    expect(await isReported(adopterId, { type: 'pet', id: petId })).toBe(true);
    expect(logError).toHaveBeenCalledWith(
      expect.stringContaining('moderation email failed'),
      expect.stringContaining('Resend is down'),
    );
    logError.mockRestore();
  });

  it('rejects an unknown reason without storing or emailing', async () => {
    const { petId } = await createOwnerWithPet();
    const adopterId = await createUser('adopter', 'adopter@test.com');

    await expect(
      fileReport.execute(
        { target: { type: 'pet', id: petId }, reason: 'boring' as 'other' },
        adopterId,
      ),
    ).rejects.toThrow(EntityError);
    expect(await reportedPetIds(adopterId)).toEqual([]);
    expect(emailService.send).not.toHaveBeenCalled();
  });

  it('is not found when the reporter does not exist', async () => {
    await expect(
      fileReport.execute(
        { target: { type: 'pet', id: 'pet-1' }, reason: 'other' },
        '507f1f77bcf86cd799439011',
      ),
    ).rejects.toThrow(NotFoundError);
  });
});
