import { Global, Module } from '@nestjs/common';
import { MongooseModule, MongooseModuleOptions } from '@nestjs/mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import {
  MongoUser,
  UserSchema,
} from '../../src/user/repositories/mongodb/user-mongo.schema';
import { MongoPet, PetSchema } from '../../src/infra/mongo/schemas/pet.schema';
import { MongoPetRepository } from '../../src/infra/repositories/mongo-pet.repository';
import { MongoPetDAO } from '../../src/infra/dao/mongo-pet.dao';
import { PET_REPOSITORY } from '../../src/core/application/repositories/pet.repository';
import { PET_DAO } from '../../src/core/application/dao/pet.dao';
import { UserRepository } from '../../src/user/repositories/user-repository.interface';
import { UserMongoDBRepository } from '../../src/user/repositories/mongodb/user-mongo.repository';
import { USER_REPOSITORY } from '../../src/core/application/repositories/user.repository';
import { USER_SESSION_REPOSITORY } from '../../src/core/application/repositories/user-session.repository';
import { MongoUserRepository } from '../../src/infra/repositories/mongo-user.repository';
import { MongoUserSessionRepository } from '../../src/infra/repositories/mongo-user-session.repository';
import {
  MongoUser as MongoUserV2,
  UserSchema as UserSchemaV2,
} from '../../src/infra/mongo/schemas/user.schema';
import {
  UserSessionSchema,
  MongoUserSession,
} from '../../src/infra/mongo/schemas/user-session.schema';
import {
  MongoAdoptionRequest,
  AdoptionRequestSchema,
} from '../../src/infra/mongo/schemas/adoption-request.schema';
import { ADOPTION_REQUEST_REPOSITORY } from '../../src/core/application/repositories/adoption-request.repository';
import { MongoAdoptionRequestRepository } from '../../src/infra/repositories/mongo-adoption-request.repository';
import { ADOPTION_REQUEST_DAO } from '../../src/core/application/dao/adoption-request.dao';
import { MongoAdoptionRequestDAO } from '../../src/infra/dao/mongo-adoption-request.dao';
import {
  MongoReport,
  ReportSchema,
} from '../../src/infra/mongo/schemas/report.schema';
import { REPORT_REPOSITORY } from '../../src/core/application/repositories/report.repository';
import { MongoReportRepository } from '../../src/infra/repositories/mongo-report.repository';
import { REPORT_DAO } from '../../src/core/application/dao/report.dao';
import { MongoReportDAO } from '../../src/infra/dao/mongo-report.dao';

let mongod: MongoMemoryReplSet;

export const rootMongooseTestModule = (options: MongooseModuleOptions = {}) =>
  MongooseModule.forRootAsync({
    useFactory: async () => {
      // Transactions only work on a replica set, so run a single-node one.
      mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
      const mongoUri = mongod.getUri();
      return {
        uri: mongoUri,
        ...options,
      };
    },
  });

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MongoUser.name, schema: UserSchema },
      { name: MongoPet.name, schema: PetSchema },
      { name: MongoUserV2.name, schema: UserSchemaV2 },
      { name: MongoUserSession.name, schema: UserSessionSchema },
      { name: MongoAdoptionRequest.name, schema: AdoptionRequestSchema },
      { name: MongoReport.name, schema: ReportSchema },
    ]),
    rootMongooseTestModule(),
  ],
  providers: [
    {
      provide: UserRepository,
      useClass: UserMongoDBRepository,
    },
    {
      provide: USER_REPOSITORY,
      useClass: MongoUserRepository,
    },
    {
      provide: USER_SESSION_REPOSITORY,
      useClass: MongoUserSessionRepository,
    },
    {
      provide: PET_REPOSITORY,
      useClass: MongoPetRepository,
    },
    {
      provide: PET_DAO,
      useClass: MongoPetDAO,
    },
    {
      provide: ADOPTION_REQUEST_REPOSITORY,
      useClass: MongoAdoptionRequestRepository,
    },
    {
      provide: ADOPTION_REQUEST_DAO,
      useClass: MongoAdoptionRequestDAO,
    },
    {
      provide: REPORT_REPOSITORY,
      useClass: MongoReportRepository,
    },
    {
      provide: REPORT_DAO,
      useClass: MongoReportDAO,
    },
  ],
  exports: [
    UserRepository,
    PET_REPOSITORY,
    PET_DAO,
    USER_REPOSITORY,
    USER_SESSION_REPOSITORY,
    ADOPTION_REQUEST_REPOSITORY,
    ADOPTION_REQUEST_DAO,
    REPORT_REPOSITORY,
    REPORT_DAO,
    MongooseModule.forFeature([{ name: MongoPet.name, schema: PetSchema }]),
  ],
})
export class TestMongoDataServicesModule {}

export const closeInMongodConnection = async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
};
