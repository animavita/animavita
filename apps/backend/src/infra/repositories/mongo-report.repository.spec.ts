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
import { Report, ReportTarget } from '../../core/domain/report/report';
import { ConflictError } from '../../core/domain/errors';
import { MongoReport } from '../mongo/schemas/report.schema';

const REPORTER = '507f1f77bcf86cd799439011';
const PET: ReportTarget = { type: 'pet', id: '507f1f77bcf86cd799439022' };
const USER: ReportTarget = { type: 'user', id: '507f1f77bcf86cd799439033' };

const aReport = (target: ReportTarget) =>
  Report.create({
    reporterId: REPORTER,
    target,
    reason: 'fake_or_scam',
    comment: 'asked for money',
  });

describe('MongoReportRepository', () => {
  let fixture: TestingModule;
  let repository: ReportRepository;

  beforeEach(async () => {
    fixture = await Test.createTestingModule({
      imports: [TestMongoDataServicesModule],
    }).compile();
    await fixture.init();
    await fixture
      .get<Model<MongoReport>>(getModelToken(MongoReport.name))
      .init();

    repository = fixture.get(REPORT_REPOSITORY);
  });

  afterEach(async () => {
    await fixture.close();
    await closeInMongodConnection();
  });

  it('returns the stored report with its generated id', async () => {
    const stored = await repository.store(aReport(PET));

    expect(stored).toBeInstanceOf(Report);
    expect(stored.id).toEqual(expect.any(String));
    expect(stored.target).toEqual(PET);
  });

  it('finds a stored report by reporter and target', async () => {
    const stored = await repository.store(aReport(PET));

    const found = await repository.getByReporterAndTarget(REPORTER, PET);

    expect(found.id).toBe(stored.id);
    expect(found.reason).toBe('fake_or_scam');
    expect(found.comment).toBe('asked for money');
    expect(await repository.getByReporterAndTarget(REPORTER, USER)).toBeNull();
  });

  it('is a conflict to store the same reporter and target twice', async () => {
    await repository.store(aReport(PET));

    await expect(repository.store(aReport(PET))).rejects.toThrow(ConflictError);
  });
});
