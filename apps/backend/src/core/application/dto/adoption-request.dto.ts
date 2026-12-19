type Party = {
  id: string;
  name: string;
  /** The account was deleted; `name` is blank. Show "Deleted user". */
  deleted: boolean;
};

type Reachable = Party & {
  phoneNumber: string;
};

type RequestedPet<Owner extends Party> = {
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
  status: 'pending' | 'accepted' | 'denied' | 'cancelled';
  denialReason: 'rejected_by_owner' | 'pet_adopted' | 'pet_removed' | null;
  createdAt: string;
  updatedAt: string;
};

export type AdoptionRequestDto = AdoptionRequestBase &
  (
    | {
        contactShared: false;
        pet: RequestedPet<Party>;
        adopter: Party;
      }
    | {
        contactShared: true;
        pet: RequestedPet<Reachable>;
        adopter: Reachable;
      }
  );
