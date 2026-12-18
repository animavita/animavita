import { Email } from '../email/email';
import { EntityError } from '../errors';
import Location from '../location/location';
import { UserPhoneNumber } from '../phone-number/phone-number';
import { UserRole } from '../role/role';
import { HasherService } from '../services/hasher.service';

export interface Attributes {
  id: string;
  name: string;
  email: Email;
  password: string;
  phoneNumber?: UserPhoneNumber;
  photoUri?: string;
  role?: UserRole;
  location?: Location;
  termsAcceptedAt?: Date;
  termsVersion?: string;
}

export class User {
  readonly id: string;
  private _name: string;
  private _email: Email;
  private _role: UserRole;
  private _hashedPassword: string;
  private _phoneNumber?: UserPhoneNumber;
  private _photoUri?: string;
  private _location?: Location;
  private _termsAcceptedAt?: Date;
  private _termsVersion?: string;

  private constructor(attributes: Attributes) {
    this.id = attributes.id;
    this._name = attributes.name;
    this._email = attributes.email;
    this._hashedPassword = attributes.password;
    this._phoneNumber = attributes.phoneNumber;
    this._photoUri = attributes.photoUri;
    this._termsAcceptedAt = attributes.termsAcceptedAt;
    this._termsVersion = attributes.termsVersion;

    if (attributes.role) {
      this._role = attributes.role;
    }

    if (attributes.location) {
      this._location = attributes.location;
    }
  }

  get name() {
    return this._name;
  }

  get email() {
    return this._email.getValue();
  }

  get phoneNumber() {
    return this._phoneNumber;
  }

  get photoUri() {
    return this._photoUri;
  }

  get location() {
    return this._location?.getValue();
  }

  get termsAcceptedAt() {
    return this._termsAcceptedAt;
  }

  get termsVersion() {
    return this._termsVersion;
  }

  get role() {
    return this._role;
  }

  verifyPassword(plainPassword: string, hasher: HasherService) {
    return hasher.compare(plainPassword, this._hashedPassword);
  }

  setLocation(location: Location) {
    this._location = location;
  }

  assignRole(role: UserRole) {
    if (this._role) {
      throw new EntityError('Role can only be assigned once');
    }

    if (role.isAdmin) {
      throw new EntityError('Cannot assign admin role to user');
    }

    this._role = role;
  }

  updatePhoneNumber(phoneNumber: UserPhoneNumber) {
    this._phoneNumber = phoneNumber;
  }

  static create(attributes: Attributes) {
    return new User(attributes);
  }
}
