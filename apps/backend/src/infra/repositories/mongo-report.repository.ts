import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, mongo } from 'mongoose';
import { Report, ReportTarget } from '../../core/domain/report/report';
import ReportRepository from '../../core/application/repositories/report.repository';
import { ConflictError } from '../../core/domain/errors';
import { MongoReport, ReportDocument } from '../mongo/schemas/report.schema';

const DUPLICATE_KEY = 11000;

@Injectable()
export class MongoReportRepository implements ReportRepository {
  constructor(
    @InjectModel(MongoReport.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  async exists(reporterId: string, target: ReportTarget): Promise<boolean> {
    if (!isValidObjectId(reporterId) || !isValidObjectId(target.id)) {
      return false;
    }

    const found = await this.reportModel.exists({
      reporterId,
      targetType: target.type,
      targetId: target.id,
    });

    return !!found;
  }

  async store(report: Report): Promise<{ id: string }> {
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

    return { id: document.id };
  }
}
