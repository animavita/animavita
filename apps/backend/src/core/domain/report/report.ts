import { EntityError } from '../errors';

export type ReportReasonType =
  | 'inappropriate_content'
  | 'selling_or_asking_money'
  | 'fake_or_scam'
  | 'offensive_behaviour'
  | 'other';

const REPORT_REASONS: ReportReasonType[] = [
  'inappropriate_content',
  'selling_or_asking_money',
  'fake_or_scam',
  'offensive_behaviour',
  'other',
];

const TARGET_TYPES = ['pet', 'user'] as const;

export const REPORT_COMMENT_MAX_LENGTH = 500;

export type ReportTarget = {
  type: typeof TARGET_TYPES[number];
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
