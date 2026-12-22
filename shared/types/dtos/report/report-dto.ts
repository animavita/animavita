export const ReportReason = {
  INAPPROPRIATE_CONTENT: "inappropriate_content",
  SELLING_OR_ASKING_MONEY: "selling_or_asking_money",
  FAKE_OR_SCAM: "fake_or_scam",
  OFFENSIVE_BEHAVIOUR: "offensive_behaviour",
  OTHER: "other",
} as const;

export type ReportReasonType = (typeof ReportReason)[keyof typeof ReportReason];

export const REPORT_COMMENT_MAX_LENGTH = 500;

export type ReportTargetType = "pet" | "user";

export type CreateReportRequest = {
  target: { type: ReportTargetType; id: string };
  reason: ReportReasonType;
  comment?: string;
};
