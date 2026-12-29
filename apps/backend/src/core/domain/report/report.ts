import { EntityError } from '../errors';

export const REPORT_REASONS = [
  'inappropriate_content',
  'selling_or_asking_money',
  'fake_or_scam',
  'offensive_behaviour',
  'other',
] as const;

export type ReportReasonType = typeof REPORT_REASONS[number];

export const TARGET_TYPES = ['pet', 'user'] as const;

export type ReportTargetType = typeof TARGET_TYPES[number];

export const REPORT_COMMENT_MAX_LENGTH = 500;

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
};

interface Attributes {
  id?: string;
  reporterId: string;
  target: ReportTarget;
  reason: string;
  comment?: string | null;
  createdAt?: Date;
}

export class Report {
  readonly id: string;
  readonly reporterId: string;
  private _target: ReportTarget;
  private _reason: ReportReasonType;
  private _comment: string | null;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    this.id = attributes.id;
    this.reporterId = attributes.reporterId;
    this.target = attributes.target;
    this.reason = attributes.reason;
    this.comment = attributes.comment;
    this.createdAt = attributes.createdAt ?? new Date();
  }

  get target(): ReportTarget {
    return this._target;
  }

  private set target(target: ReportTarget) {
    if (!TARGET_TYPES.includes(target?.type) || !target.id) {
      throw new EntityError('A report needs a pet or a user to report');
    }

    if (target.type === 'user' && target.id === this.reporterId) {
      throw new EntityError('You cannot report yourself');
    }

    this._target = { type: target.type, id: target.id };
  }

  get reason(): ReportReasonType {
    return this._reason;
  }

  private set reason(reason: string) {
    if (!REPORT_REASONS.includes(reason as ReportReasonType)) {
      throw new EntityError(
        `Invalid report reason: ${reason}. Must be one of: ${REPORT_REASONS.join(
          ', ',
        )}`,
      );
    }

    this._reason = reason as ReportReasonType;
  }

  get comment(): string | null {
    return this._comment;
  }

  private set comment(comment: string | null | undefined) {
    if (comment != null && typeof comment !== 'string') {
      throw new EntityError('A report comment must be text');
    }

    const trimmed = comment?.trim();

    if (trimmed && trimmed.length > REPORT_COMMENT_MAX_LENGTH) {
      throw new EntityError(
        `A report comment cannot be longer than ${REPORT_COMMENT_MAX_LENGTH} characters`,
      );
    }

    this._comment = trimmed || null;
  }

  static create(attributes: Attributes) {
    return new Report(attributes);
  }
}
