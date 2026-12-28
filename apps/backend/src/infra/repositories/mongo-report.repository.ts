import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, mongo } from 'mongoose';
import { Report, ReportTarget } from '../../core/domain/report/report';
import ReportRepository from '../../core/application/repositories/report.repository';
import { ConflictError } from '../../core/domain/errors';
import { MongoReport, ReportDocument } from '../mongo/schemas/report.schema';

const DUPLICATE_KEY = 11000;

const toEntity = (document: ReportDocument) =>
  Report.create({
    id: document.id,
    reporterId: document.reporterId.toString(),
    target: { type: document.targetType, id: document.targetId.toString() },
    reason: document.reason,
    comment: document.comment,
    createdAt: document.get('createdAt'),
  });

@Injectable()
export class MongoReportRepository implements ReportRepository {
  constructor(
    @InjectModel(MongoReport.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  async getByReporterAndTarget(
    reporterId: string,
    target: ReportTarget,
  ): Promise<Report | null> {
    if (!isValidObjectId(reporterId) || !isValidObjectId(target.id)) {
      return null;
    }

    const document = await this.reportModel.findOne({
      reporterId,
      targetType: target.type,
      targetId: target.id,
    });

    return document ? toEntity(document) : null;
  }

  async store(report: Report): Promise<Report> {
    const document = new this.reportModel({
      reporterId: report.reporterId,
      targetType: report.target.type,
      targetId: report.target.id,
      reason: report.reason,
      comment: report.comment,
      createdAt: report.createdAt,
    });

    try {
      await document.save();
    } catch (error) {
      if (
        error instanceof mongo.MongoServerError &&
        error.code === DUPLICATE_KEY
      ) {
        throw new ConflictError('You have already reported this');
      }

      throw error;
    }

    return toEntity(document);
  }
}
