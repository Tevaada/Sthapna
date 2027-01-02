export const TASK_SUBMISSION_STATUS = Object.freeze({
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REVISION_REQUIRED: "Revision Required",
});

export const TASK_SUBMISSION_STATUS_CONFIG = Object.freeze({
  [TASK_SUBMISSION_STATUS.SUBMITTED]: {
    label: "Submitted",
    variant: "primary",
  },

  [TASK_SUBMISSION_STATUS.APPROVED]: {
    label: "Approved",
    variant: "success",
  },

  [TASK_SUBMISSION_STATUS.REVISION_REQUIRED]: {
    label: "Revision Required",
    variant: "warning",
  },
});

export const TASK_SUBMISSION_LIMITS = Object.freeze({
  NOTES_MAX_LENGTH: 2000,
  MAX_LINKS: 5,
  LINK_MAX_LENGTH: 2048,
  MAX_ATTACHMENTS: 5,
  FILE_NAME_MAX_LENGTH: 255,
  MAX_FILE_SIZE: 10 * 1024 * 1024,
  MAX_TOTAL_FILE_SIZE: 25 * 1024 * 1024,
});

export const TASK_SUBMISSION_DEFAULTS = Object.freeze({
  status: TASK_SUBMISSION_STATUS.SUBMITTED,
  PAGE_SIZE: 10,
});

export const TASK_SUBMISSION_FILE_TYPES = Object.freeze([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "txt",
  "csv",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "zip",
  "js",
  "jsx",
  "ts",
  "tsx",
  "html",
  "css",
  "json",
  "php",
  "sql",
  "md",
]);