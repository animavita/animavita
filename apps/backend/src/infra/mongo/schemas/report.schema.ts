import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoUser } from './user.schema';

@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'reports',
})
export class MongoReport {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  reporterId: string;

  @Prop({ required: true, enum: ['pet', 'user'] })
  targetType: 'pet' | 'user';

  @Prop({ required: true, type: Types.ObjectId })
  targetId: string;

  @Prop({
    required: true,
    enum: [
      'inappropriate_content',
      'selling_or_asking_money',
      'fake_or_scam',
      'offensive_behaviour',
      'other',
    ],
  })
  reason: string;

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
