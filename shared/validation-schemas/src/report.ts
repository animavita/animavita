import * as Joi from "joi";

import { REPORT_COMMENT_MAX_LENGTH, ReportReason } from "@animavita/types";

export const reportValidationSchema = Joi.object({
  reason: Joi.string()
    .valid(...Object.values(ReportReason))
    .required(),
  comment: Joi.string().trim().max(REPORT_COMMENT_MAX_LENGTH).allow(""),
});
