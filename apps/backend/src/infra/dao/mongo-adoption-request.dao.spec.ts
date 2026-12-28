import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../test/utils/in-memory-mongo';
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../core/application/dao/adoption-request.dao';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../core/application/repositories/report.repository';
import { Report, ReportTarget } from '../../core/domain/report/report';
import { MongoAdoptionRequest } from '../mongo/schemas/adoption-request.schema';

const ADOPTER = '507f1f77bcf86cd799439011';
const OTHER_ADOPTER = '507f1f77bcf86cd799439012';
const REQUESTED_PET = '507f1f77bcf86cd799439021';
const REPORTED_PET = '507f1f77bcf86cd799439022';
const OTHERS_PET = '507f1f77bcf86cd799439023';

describe('MongoAdoptionRequestDAO.getRequestedPetIds', () => {
  let fixture: TestingModule;
  let dao: AdoptionRequestDao;
  let reportRepository: ReportRepository;
  let adoptionRequestModel: Model<MongoAdoptionRequest>;

  const request = (petId: string, adopterId = ADOPTER) =>
    adoptionRequestModel.create({ petId, adopterId, status: 'pending' });

  const report = (target: ReportTarget, reporterId = ADOPTER) =>
    reportRepository.store(
      Report.create({ reporterId, target, reason: 'other' }),
    );

  beforeEach(async () => {
    fixture = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
    }).compile();
    await fixture.init();

    dao = fixture.get(ADOPTION_REQUEST_DAO);
    reportRepository = fixture.get(REPORT_REPOSITORY);
    adoptionRequestModel = fixture.get(
      getModelToken(MongoAdoptionRequest.name),
    );
  });

  afterEach(async () => {
    await fixture.close();
    await closeInMongodConnection();
  });

  it('returns only requested pets by default', async () => {
    await request(REQUESTED_PET);
    await report({ type: 'pet', id: REPORTED_PET });

    expect(await dao.getRequestedPetIds(ADOPTER)).toEqual([REQUESTED_PET]);
  });

  it('adds the pets the adopter reported when asked to', async () => {
    await request(REQUESTED_PET);
    await report({ type: 'pet', id: REPORTED_PET });
    await report({ type: 'user', id: OTHER_ADOPTER });
    await request(OTHERS_PET, OTHER_ADOPTER);
    await report({ type: 'pet', id: OTHERS_PET }, OTHER_ADOPTER);

    const ids = await dao.getRequestedPetIds(ADOPTER, {
      includeReportedPets: true,
    });

    expect(ids.sort()).toEqual([REQUESTED_PET, REPORTED_PET]);
  });

  it('returns reported pets for an adopter who never requested one', async () => {
    await report({ type: 'pet', id: REPORTED_PET });

    expect(
      await dao.getRequestedPetIds(ADOPTER, { includeReportedPets: true }),
    ).toEqual([REPORTED_PET]);
  });

  it('lists a pet once when it was both requested and reported', async () => {
    await request(REQUESTED_PET);
    await report({ type: 'pet', id: REQUESTED_PET });

    expect(
      await dao.getRequestedPetIds(ADOPTER, { includeReportedPets: true }),
    ).toEqual([REQUESTED_PET]);
  });
});
