import {
  TASK_REVIEW_DECISION,
  TASK_REVIEW_LIMITS,
} from "../constants/taskReviewConstants";

import {
  TASK_SUBMISSION_STATUS,
} from "../constants/taskSubmissionConstants";

import {
  isValidTaskTimestamp,
} from "./taskValidation";

// ==========================================
// COMMON VALIDATION
// ==========================================

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

// ==========================================
// REVIEW DECISION VALIDATION
// ==========================================

export function isValidTaskReviewDecision(value) {
  return Object.values(
    TASK_REVIEW_DECISION
  ).includes(value);
}

// ==========================================
// REVIEW INPUT VALIDATION
// ==========================================

export function validateTaskReviewInput(input = {}) {
  const errors = {};

  const data = isObject(input) ? input : {};

  const decision =
    typeof data.decision === "string"
      ? data.decision
      : "";

  const feedback =
    typeof data.feedback === "string"
      ? data.feedback.trim()
      : "";

  // Decision

  if (!isValidTaskReviewDecision(decision)) {
    errors.decision =
      "Please select a valid review decision.";
  }

  // Feedback

  if (
    data.feedback !== undefined &&
    typeof data.feedback !== "string"
  ) {
    errors.feedback = "Invalid review feedback.";
  } else if (
    feedback.length >
    TASK_REVIEW_LIMITS.FEEDBACK_MAX_LENGTH
  ) {
    errors.feedback =
      "Feedback cannot exceed 2000 characters.";
  } else if (
    decision ===
      TASK_REVIEW_DECISION.REVISION_REQUIRED &&
    !feedback
  ) {
    errors.feedback =
      "Feedback is required when requesting a revision.";
  }

  return {
    isValid: Object.keys(errors).length === 0,

    errors,

    values: {
      decision,
      feedback,
    },
  };
}

// ==========================================
// REVIEW RECORD VALIDATION
// ==========================================

export function isValidTaskReview(review) {
  if (!isObject(review)) {
    return false;
  }

  if (
    !isNonEmptyString(review.id) ||
    !isNonEmptyString(review.workspaceId) ||
    !isNonEmptyString(review.projectId) ||
    !isNonEmptyString(review.taskId) ||
    !isNonEmptyString(review.submissionId) ||
    !isNonEmptyString(review.reviewedBy) ||
    !isValidTaskTimestamp(review.reviewedAt) ||
    typeof review.feedback !== "string"
  ) {
    return false;
  }

  const validation =
    validateTaskReviewInput(review);

  return (
    validation.isValid &&
    review.decision ===
      validation.values.decision &&
    review.feedback ===
      validation.values.feedback
  );
}

// ==========================================
// REVIEW COLLECTION VALIDATION
// ==========================================

export function validateTaskReviews(
  reviews,
  submissions
) {
  if (
    !Array.isArray(reviews) ||
    !Array.isArray(submissions)
  ) {
    return false;
  }

  const submissionsById = new Map(
    submissions.map((submission) => [
      submission.id,
      submission,
    ])
  );

  const reviewIds = new Set();
  const reviewedSubmissionIds = new Set();

  for (const review of reviews) {
    if (!isValidTaskReview(review)) {
      return false;
    }

    // Prevent duplicate review IDs.

    if (reviewIds.has(review.id)) {
      return false;
    }

    // Each submission can be reviewed once.

    if (
      reviewedSubmissionIds.has(
        review.submissionId
      )
    ) {
      return false;
    }

    const submission = submissionsById.get(
      review.submissionId
    );

    // Validate submission relationship.

    if (
      !submission ||
      submission.workspaceId !==
        review.workspaceId ||
      submission.projectId !==
        review.projectId ||
      submission.taskId !== review.taskId
    ) {
      return false;
    }

    // Prevent self-review.

    if (
      submission.submittedBy ===
      review.reviewedBy
    ) {
      return false;
    }

    // Review cannot precede submission.

    if (
      Date.parse(review.reviewedAt) <
      Date.parse(submission.submittedAt)
    ) {
      return false;
    }

    // Submission status must match its review.

    if (
      submission.status !== review.decision
    ) {
      return false;
    }

    reviewIds.add(review.id);

    reviewedSubmissionIds.add(
      review.submissionId
    );
  }

  // Every reviewed submission must have a review.
  // Pending submissions must not have a review.

  for (const submission of submissions) {
    const hasReview =
      reviewedSubmissionIds.has(submission.id);

    const requiresReview =
      submission.status !==
      TASK_SUBMISSION_STATUS.SUBMITTED;

    if (hasReview !== requiresReview) {
      return false;
    }
  }

  return true;
}