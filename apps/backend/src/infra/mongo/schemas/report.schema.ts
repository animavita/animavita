import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoUser } from './user.schema';
import {
  REPORT_REASONS,
  ReportReasonType,
  ReportTargetType,
  TARGET_TYPES,
} from '../../../core/domain/report/report';

export const REPORTS_COLLECTION = 'reports';

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: REPORTS_COLLECTION,
})
export class MongoReport {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  reporterId: string;

  @Prop({ required: true, enum: TARGET_TYPES })
  targetType: ReportTargetType;

  @Prop({ required: true, type: Types.ObjectId })
  targetId: string;

  @Prop({ required: true, enum: REPORT_REASONS })
  reason: ReportReasonType;

  @Prop({ required: false, default: null })
  comment?: string | null;
}

export type ReportDocument = HydratedDocument<MongoReport> &
  SchemaTimestampsConfig;

export const ReportSchema = SchemaFactory.createForClass(MongoReport);

ReportSchema.index(
  { reporterId: 1, targetType: 1, targetId: 1 },
  { unique: true },
);
