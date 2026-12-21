export function requiredUnlessDeleted(this: { deleted?: boolean }) {
  return !this.deleted;
}
