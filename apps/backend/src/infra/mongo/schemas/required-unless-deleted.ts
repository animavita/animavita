// A deleted account keeps its row but loses these fields. See ADR-0008.
export function requiredUnlessDeleted(this: { deleted?: boolean }) {
  return !this.deleted;
}
