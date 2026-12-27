import {
  TASK_SUBMISSION_STATUS,
} from "../constants/taskSubmissionConstants";

import {
  isValidTaskReview,
} from "./taskReviewValidation";

// ==========================================
// CREATE REVIEW RECORD
// ==========================================

export function createTaskReview({
  submission,
  userId,
  values,
}) {
  if (
    !submission ||
    submission.status !==
      TASK_SUBMISSION_STATUS.SUBMITTED
  ) {
    throw new Error(
      "This submission is no longer awaiting review."
    );
  }

  if (submission.submittedBy === userId) {
    throw new Error(
      "You cannot review your own submission."
    );
  }

  const review = {
    id: crypto.randomUUID(),

    workspaceId: submission.workspaceId,
    projectId: submission.projectId,
    taskId: submission.taskId,
    submissionId: submission.id,

    reviewedBy: userId,
    reviewedAt: new Date().toISOString(),

    decision: values.decision,
    feedback: values.feedback,
  };

  if (!isValidTaskReview(review)) {
    throw new Error(
      "Invalid task review."
    );
  }

  if (
    Date.parse(review.reviewedAt) <
    Date.parse(submission.submittedAt)
  ) {
    throw new Error(
      "Review timestamp cannot precede submission."
    );
  }

  return review;
}

// ==========================================
// APPLY REVIEW TO TASK DATA
// ==========================================

export function applyTaskReview(data, review) {
  if (!isValidTaskReview(review)) {
    throw new Error("Invalid task review.");
  }

  const submission = data.taskSubmissions.find(
    (item) => item.id === review.submissionId
  );

  if (
    !submission ||
    submission.workspaceId !== review.workspaceId ||
    submission.projectId !== review.projectId ||
    submission.taskId !== review.taskId
  ) {
    throw new Error(
      "Submission is unavailable."
    );
  }

  if (
    submission.status !==
      TASK_SUBMISSION_STATUS.SUBMITTED ||
    data.taskReviews.some(
      (item) =>
        item.submissionId === review.submissionId
    )
  ) {
    throw new Error(
      "This submission has already been reviewed."
    );
  }

  if (
    submission.submittedBy === review.reviewedBy ||
    Date.parse(review.reviewedAt) <
      Date.parse(submission.submittedAt)
  ) {
    throw new Error(
      "Invalid review relationship."
    );
  }

  return {
    ...data,

    taskSubmissions: data.taskSubmissions.map(
      (item) =>
        item.id === review.submissionId
          ? {
              ...item,
              status: review.decision,
            }
          : item
    ),

    taskReviews: [
      ...data.taskReviews,
      review,
    ],
  };
}

// ==========================================
// REMOVE REVIEWS FOR DELETED TASKS
// ==========================================

export function removeTaskReviews(
  data,
  taskIds
) {
  const deletedTaskIds = new Set(taskIds);

  return {
    ...data,

    taskReviews: data.taskReviews.filter(
      (review) =>
        !deletedTaskIds.has(review.taskId)
    ),
  };
}