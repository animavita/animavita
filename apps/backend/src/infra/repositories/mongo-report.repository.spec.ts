import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  closeInMongodConnection,
  TestMongoDataServicesModule,
} from '../../../test/utils/in-memory-mongo';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../core/application/repositories/report.repository';
import { REPORT_DAO, ReportDao } from '../../core/application/dao/report.dao';
import { Report, ReportTarget } from '../../core/domain/report/report';
import { ConflictError } from '../../core/domain/errors';
import { MongoReport } from '../mongo/schemas/report.schema';

const REPORTER = '507f1f77bcf86cd799439011';
const PET: ReportTarget = { type: 'pet', id: '507f1f77bcf86cd799439022' };
const USER: ReportTarget = { type: 'user', id: '507f1f77bcf86cd799439033' };

const aReport = (target: ReportTarget, reporterId = REPORTER) =>
  Report.create({ reporterId, target, reason: 'other' });

describe('MongoReportRepository and MongoReportDAO', () => {
  let fixture: TestingModule;
  let repository: ReportRepository;
  let dao: ReportDao;

  beforeEach(async () => {
    fixture = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
    }).compile();
    await fixture.init();
    await fixture
      .get<Model<MongoReport>>(getModelToken(MongoReport.name))
      .init();

    repository = fixture.get(REPORT_REPOSITORY);
    dao = fixture.get(REPORT_DAO);
  });

  afterEach(async () => {
    await fixture.close();
    await closeInMongodConnection();
  });

  it('finds a stored report by reporter and target', async () => {
    await repository.store(aReport(PET));

    expect(await repository.exists(REPORTER, PET)).toBe(true);
    expect(await repository.exists(REPORTER, USER)).toBe(false);
  });

  it('is a conflict to store the same reporter and target twice', async () => {
    await repository.store(aReport(PET));

    await expect(repository.store(aReport(PET))).rejects.toThrow(ConflictError);
  });

  it('lists only the pets this reporter reported', async () => {
    await repository.store(aReport(PET));
    await repository.store(aReport(USER));
    await repository.store(aReport(PET, '507f1f77bcf86cd799439044'));

    expect(await dao.getReportedPetIds(REPORTER)).toEqual([PET.id]);
  });
});
