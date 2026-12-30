export const REPORT_REASONS = [
  "inappropriate_content",
  "selling_or_asking_money",
  "fake_or_scam",
  "offensive_behaviour",
  "other",
] as const;

export type ReportReasonType = (typeof REPORT_REASONS)[number];

export const REPORT_COMMENT_MAX_LENGTH = 500;

export const REPORT_TARGET_TYPES = ["pet", "user"] as const;

export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export type CreateReportRequest = {
  target: { type: ReportTargetType; id: string };
  reason: ReportReasonType;
  comment?: string;
};

export type CreateReportResponse = {
  id: string;
};
