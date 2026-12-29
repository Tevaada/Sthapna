import { TASK_STATUS } from "../constants/taskConstants";
import { TASK_SUBMISSION_STATUS } from "../constants/taskSubmissionConstants";
import { getTaskDeadlineInfo, TASK_DEADLINE } from "./taskDeadline";

export const ASSIGNMENT_CATEGORIES = [
  ["upcoming", "Upcoming"],
  ["overdue", "Past due"],
  ["pending", "Pending review"],
  ["revision", "Revision required"],
  ["completed", "Completed"],
];

export const REVIEW_CATEGORIES = [
  ["pending", "Pending review"],
  ["approved", "Approved"],
  ["revision", "Revision required"],
];

export function getAssignmentCategory(task, latest, today) {
  // The latest authorized attempt takes precedence over task execution status.
  switch (latest?.status) {
    case TASK_SUBMISSION_STATUS.SUBMITTED: return "pending";
    case TASK_SUBMISSION_STATUS.REVISION_REQUIRED: return "revision";
    case TASK_SUBMISSION_STATUS.APPROVED: return "completed";
    default:
      if (task.status === TASK_STATUS.COMPLETED) return "completed";
      return getTaskDeadlineInfo(task, today).state === TASK_DEADLINE.OVERDUE
        ? "overdue"
        : "upcoming";
  }
}

export function getReviewCategory(submission) {
  switch (submission.status) {
    case TASK_SUBMISSION_STATUS.APPROVED: return "approved";
    case TASK_SUBMISSION_STATUS.REVISION_REQUIRED: return "revision";
    default: return "pending";
  }
}

export function academicHref(path, filters = {}) {
  const params = new URLSearchParams();
  for (const key of ["category", "project", "q"]) {
    const value = filters[key];
    if (typeof value === "string" && value && value !== "all") params.set(key, value);
  }
  return params.size ? `${path}?${params}` : path;
}
