import { EntityError } from '../../errors/entity.error';

const allowedValues = ['available', 'adopted'] as const;

export type PetStatusType = typeof allowedValues[number];

export default class PetStatus {
  private value: PetStatusType;

  constructor(value: string) {
    if (!allowedValues.includes(value as PetStatusType)) {
      throw new EntityError(
        `Invalid status. Allowed values are ${allowedValues.join(',')}`,
      );
    }

    this.value = value as PetStatusType;
  }

  getValue() {
    return this.value;
  }
}
