import {
  TASK_SUBMISSION_STATUS,
} from "./taskSubmissionConstants";

export const TASK_REVIEW_DECISION = Object.freeze({
  APPROVED: TASK_SUBMISSION_STATUS.APPROVED,

  REVISION_REQUIRED:
    TASK_SUBMISSION_STATUS.REVISION_REQUIRED,
});

export const TASK_REVIEW_DECISION_CONFIG = Object.freeze({
  [TASK_REVIEW_DECISION.APPROVED]: {
    label: "Approve",
    variant: "success",
  },

  [TASK_REVIEW_DECISION.REVISION_REQUIRED]: {
    label: "Request Revision",
    variant: "warning",
  },
});

export const TASK_REVIEW_DECISION_OPTIONS = Object.freeze([
  {
    value: TASK_REVIEW_DECISION.APPROVED,
    label: "Approve Submission",
  },

  {
    value: TASK_REVIEW_DECISION.REVISION_REQUIRED,
    label: "Request Revision",
  },
]);

export const TASK_REVIEW_LIMITS = Object.freeze({
  FEEDBACK_MAX_LENGTH: 2000,
});

export const TASK_REVIEW_DEFAULTS = Object.freeze({
  decision: "",
  feedback: "",
});