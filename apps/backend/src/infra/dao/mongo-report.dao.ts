import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { ReportDao } from '../../core/application/dao/report.dao';
import { MongoReport, ReportDocument } from '../mongo/schemas/report.schema';

@Injectable()
export class MongoReportDAO implements ReportDao {
  constructor(
    @InjectModel(MongoReport.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  async getReportedPetIds(reporterId: string): Promise<string[]> {
    if (!isValidObjectId(reporterId)) return [];

    const documents = await this.reportModel
      .find({ reporterId, targetType: 'pet' })
      .select('targetId')
      .lean();

    return documents.map((doc) => doc.targetId.toString());
  }
}
