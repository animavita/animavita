import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';
import { AdoptionRequestDao } from '../../core/application/dao/adoption-request.dao';
import {
  MongoAdoptionRequest,
  AdoptionRequestDocument,
} from '../mongo/schemas/adoption-request.schema';
import { AdoptionRequestDto } from '../../core/application/dto/adoption-request.dto';
import { REPORTS_COLLECTION } from '../mongo/schemas/report.schema';

@Injectable()
export class MongoAdoptionRequestDAO implements AdoptionRequestDao {
  constructor(
    @InjectModel(MongoAdoptionRequest.name)
    private readonly adoptionRequestModel: Model<AdoptionRequestDocument>,
  ) {}

  private buildLookupAndProjectPipeline(options?: {
    filterByPetOwner?: string;
  }): PipelineStage[] {
    const stages: PipelineStage[] = [
      {
        $addFields: {
          petIdAsObjectId: { $toObjectId: '$petId' },
          adopterIdAsObjectId: { $toObjectId: '$adopterId' },
        },
      },
      {
        $lookup: {
          from: 'pets',
          localField: 'petIdAsObjectId',
          foreignField: '_id',
          as: 'petData',
        },
      },
      {
        $unwind: {
          path: '$petData',
          preserveNullAndEmptyArrays: false,
        },
      },
    ];

    if (options?.filterByPetOwner) {
      stages.push({
        $match: {
          $expr: {
            $eq: [{ $toString: '$petData.user' }, options.filterByPetOwner],
          },
        },
      });
    }

    stages.push(
      {
        $addFields: {
          ownerIdAsObjectId: { $toObjectId: '$petData.user' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'adopterIdAsObjectId',
          foreignField: '_id',
          as: 'adopterData',
        },
      },
      {
        $unwind: {
          path: '$adopterData',
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'ownerIdAsObjectId',
          foreignField: '_id',
          as: 'ownerData',
        },
      },
      {
        $unwind: {
          path: '$ownerData',
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $sort: { createdAt: -1 },
      },
      {
        $project: {
          _id: 1,
          petId: 1,
          adopterId: 1,
          status: 1,
          denialReason: 1,
          contactShared: 1,
          createdAt: 1,
          updatedAt: 1,
          pet: {
            _id: '$petData._id',
            name: '$petData.name',
            breed: '$petData.breed',
            type: '$petData.type',
            owner: {
              _id: '$ownerData._id',
              name: '$ownerData.name',
              phoneNumber: '$ownerData.phoneNumber',
              deleted: '$ownerData.deleted',
            },
          },
          adopter: {
            _id: '$adopterData._id',
            name: '$adopterData.name',
            phoneNumber: '$adopterData.phoneNumber',
            deleted: '$adopterData.deleted',
          },
        },
      },
    );

    return stages;
  }

  private mapToDto(doc: any): AdoptionRequestDto {
    const base = {
      id: doc._id.toString(),
      petId: doc.petId.toString(),
      adopterId: doc.adopterId.toString(),
      status: doc.status,
      denialReason: doc.denialReason ?? null,
      createdAt: doc.createdAt.toString(),
      updatedAt: doc.updatedAt.toString(),
    };
    const pet = {
      id: doc.pet._id.toString(),
      name: doc.pet.name,
      breed: doc.pet.breed,
      type: doc.pet.type,
    };
    const owner = {
      id: doc.pet.owner._id.toString(),
      name: doc.pet.owner.name,
      deleted: doc.pet.owner.deleted === true,
    };
    const adopter = {
      id: doc.adopter._id.toString(),
      name: doc.adopter.name,
      deleted: doc.adopter.deleted === true,
    };

    if (doc.contactShared) {
      return {
        ...base,
        contactShared: true,
        pet: {
          ...pet,
          owner: { ...owner, phoneNumber: doc.pet.owner.phoneNumber },
        },
        adopter: { ...adopter, phoneNumber: doc.adopter.phoneNumber },
      };
    }

    return { ...base, contactShared: false, pet: { ...pet, owner }, adopter };
  }

  async getByAdopter(adopterId: string): Promise<AdoptionRequestDto[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          adopterId,
        },
      },
      ...this.buildLookupAndProjectPipeline(),
    ];

    const documents = await this.adoptionRequestModel.aggregate(pipeline);
    return documents.map((doc) => this.mapToDto(doc));
  }

  async getByOwner(ownerId: string): Promise<AdoptionRequestDto[]> {
    const pipeline: PipelineStage[] = [
      ...this.buildLookupAndProjectPipeline({ filterByPetOwner: ownerId }),
    ];

    const documents = await this.adoptionRequestModel.aggregate(pipeline);
    return documents.map((doc) => this.mapToDto(doc));
  }

  async getRequestedPetIds(
    adopterId: string,
    options?: { includeReportedPets?: boolean },
  ): Promise<string[]> {
    const pipeline: PipelineStage[] = [
      { $match: { adopterId } },
      { $project: { _id: 0, petId: 1 } },
    ];

    if (options?.includeReportedPets) {
      pipeline.push({
        $unionWith: {
          coll: REPORTS_COLLECTION,
          pipeline: [
            { $match: { reporterId: adopterId, targetType: 'pet' } },
            { $project: { _id: 0, petId: '$targetId' } },
          ],
        },
      });
    }

    const documents = await this.adoptionRequestModel.aggregate<{
      petId: string;
    }>(pipeline);

    return [...new Set(documents.map((doc) => doc.petId.toString()))];
  }
}
