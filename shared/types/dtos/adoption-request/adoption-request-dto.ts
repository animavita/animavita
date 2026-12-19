export const AdoptionRequestStatus = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  DENIED: 'denied',
  CANCELLED: 'cancelled',
} as const;

export type AdoptionRequestStatusType =
  | 'pending'
  | 'accepted'
  | 'denied'
  | 'cancelled';

/**
 * Why a request was denied. Lets an adopter be told the pet found a home rather
 * than that they were personally turned down. Only set on denied requests.
 */
export const DenialReason = {
  REJECTED_BY_OWNER: 'rejected_by_owner',
  PET_ADOPTED: 'pet_adopted',
  PET_REMOVED: 'pet_removed',
} as const;

export type DenialReasonType =
  | 'rejected_by_owner'
  | 'pet_adopted'
  | 'pet_removed';

type AdoptionRequestParty = {
  id: string;
  name: string;
  /** The account was deleted; `name` is blank. Show "Deleted user". */
  deleted: boolean;
};

type ReachableAdoptionRequestParty = AdoptionRequestParty & {
  phoneNumber: string;
};

type RequestedPet<Owner extends AdoptionRequestParty> = {
  id: string;
  name: string;
  breed: string;
  type: string;
  owner: Owner;
};

type AdoptionRequestBase = {
  id: string;
  petId: string;
  adopterId: string;
  status: AdoptionRequestStatusType;
  denialReason: DenialReasonType | null;
  createdAt: string;
  updatedAt: string;
};

export type AdoptionRequestResponse = AdoptionRequestBase &
  (
    | {
        contactShared: false;
        pet: RequestedPet<AdoptionRequestParty>;
        adopter: AdoptionRequestParty;
      }
    | {
        contactShared: true;
        pet: RequestedPet<ReachableAdoptionRequestParty>;
        adopter: ReachableAdoptionRequestParty;
      }
  );
