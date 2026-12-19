import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig } from 'mongoose';

export class MongoLocation {
  @Prop({ enum: ['Point'], default: 'Point' })
  type: string;

  @Prop({ required: true })
  coordinates: number[];
}

// A deleted account keeps its row but loses these fields. See ADR-0008.
function requiredUnlessDeleted(this: { deleted?: boolean }) {
  return !this.deleted;
}

@Schema({ timestamps: true, collection: 'users' })
export class MongoUser {
  @Prop({ required: requiredUnlessDeleted })
  name: string;

  @Prop({ required: requiredUnlessDeleted })
  email: string;

  @Prop({ required: requiredUnlessDeleted })
  password: string;

  @Prop()
  phoneNumber: string;

  @Prop()
  location: MongoLocation;

  @Prop()
  photoUri: string;

  @Prop()
  termsAcceptedAt: Date;

  @Prop()
  termsVersion: string;

  @Prop({ default: false })
  deleted?: boolean;

  @Prop()
  refreshToken: string;
}

export type UserDocument = HydratedDocument<MongoUser> & SchemaTimestampsConfig;

export const UserSchema = SchemaFactory.createForClass(MongoUser);
