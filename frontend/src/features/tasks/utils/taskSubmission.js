import {
  TASK_SUBMISSION_DEFAULTS,
} from "../constants/taskSubmissionConstants";

import {
  isValidTaskSubmission,
} from "./taskSubmissionValidation";

export function getNextSubmissionAttempt(
  submissions,
  taskId,
  userId
) {
  const latestAttempt = submissions.reduce(
    (highest, submission) => {
      if (
        submission.taskId !== taskId ||
        submission.submittedBy !== userId
      ) {
        return highest;
      }

      return Math.max(
        highest,
        submission.attempt
      );
    },
    0
  );

  return latestAttempt + 1;
}

export function createTaskSubmission({
  task,
  userId,
  submissions,
  values,
}) {
  const submission = {
    id: crypto.randomUUID(),

    workspaceId: task.workspaceId,
    projectId: task.projectId,
    taskId: task.id,

    submittedBy: userId,
    submittedAt: new Date().toISOString(),

    attempt: getNextSubmissionAttempt(
      submissions,
      task.id,
      userId
    ),

    status: TASK_SUBMISSION_DEFAULTS.status,

    notes: values.notes,

    links: [...values.links],

    attachments: values.attachments.map(
      (attachment) => ({
        id: attachment.id,
        name: attachment.name,
        type: attachment.type,
        size: attachment.size,
      })
    ),
  };

  if (!isValidTaskSubmission(submission)) {
    throw new Error(
      "Invalid task submission."
    );
  }

  return submission;
}

export function sortTaskSubmissions(submissions) {
  return [...submissions]
    .reverse()
    .sort(
      (first, second) =>
        Date.parse(second.submittedAt) -
        Date.parse(first.submittedAt)
    );
}