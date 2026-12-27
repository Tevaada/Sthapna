import {
  TASK_SUBMISSION_STATUS,
  TASK_SUBMISSION_LIMITS,
  TASK_SUBMISSION_FILE_TYPES,
} from "../constants/taskSubmissionConstants";

import {
  isValidTaskTimestamp,
} from "./taskValidation";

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

export function isValidSubmissionLink(value) {
  if (
    !isNonEmptyString(value) ||
    value.length > TASK_SUBMISSION_LIMITS.LINK_MAX_LENGTH
  ) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      ["http:", "https:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function isValidSubmissionAttachment(file) {
  if (!isObject(file)) {
    return false;
  }

  if (
    !isNonEmptyString(file.id) ||
    !isNonEmptyString(file.name) ||
    file.name.length >
      TASK_SUBMISSION_LIMITS.FILE_NAME_MAX_LENGTH ||
    /[/\\\u0000-\u001f\u007f]/.test(file.name) ||
    typeof file.type !== "string" ||
    !Number.isSafeInteger(file.size) ||
    file.size <= 0 ||
    file.size >
      TASK_SUBMISSION_LIMITS.MAX_FILE_SIZE
  ) {
    return false;
  }

  const extension = file.name
    .split(".")
    .pop()
    .toLowerCase();

  return (
    file.name.lastIndexOf(".") > 0 &&
    TASK_SUBMISSION_FILE_TYPES.includes(extension)
  );
}

export function validateTaskSubmissionInput(input = {}) {
  const errors = {};

  const data = isObject(input) ? input : {};

  const notes =
    typeof data.notes === "string"
      ? data.notes.trim()
      : "";

  const links = Array.isArray(data.links)
    ? data.links.map((link) =>
        typeof link === "string"
          ? link.trim()
          : link
      )
    : [];

  const attachments = Array.isArray(data.attachments)
    ? data.attachments
    : [];

  // Notes

  if (
    data.notes !== undefined &&
    typeof data.notes !== "string"
  ) {
    errors.notes = "Invalid submission notes.";
  } else if (
    notes.length >
    TASK_SUBMISSION_LIMITS.NOTES_MAX_LENGTH
  ) {
    errors.notes =
      "Submission notes cannot exceed 2000 characters.";
  }

  // Links

  if (
    data.links !== undefined &&
    !Array.isArray(data.links)
  ) {
    errors.links = "Invalid submission links.";
  } else if (
    links.length > TASK_SUBMISSION_LIMITS.MAX_LINKS
  ) {
    errors.links = "You can add up to 5 links.";
  } else if (
    !links.every(isValidSubmissionLink)
  ) {
    errors.links = "Please enter valid HTTP or HTTPS links.";
  } else if (
    new Set(links).size !== links.length
  ) {
    errors.links = "Duplicate links are not allowed.";
  }

  // Attachments

  if (
    data.attachments !== undefined &&
    !Array.isArray(data.attachments)
  ) {
    errors.attachments = "Invalid attachments.";
  } else if (
    attachments.length >
    TASK_SUBMISSION_LIMITS.MAX_ATTACHMENTS
  ) {
    errors.attachments =
      "You can attach up to 5 files.";
  } else if (
    !attachments.every(isValidSubmissionAttachment)
  ) {
    errors.attachments =
      "One or more attachments are invalid.";
  } else if (
    new Set(attachments.map((file) => file.id)).size !==
    attachments.length
  ) {
    errors.attachments =
      "Duplicate attachments are not allowed.";
  } else {
    const totalSize = attachments.reduce(
      (total, file) => total + file.size,
      0
    );

    if (
      totalSize >
      TASK_SUBMISSION_LIMITS.MAX_TOTAL_FILE_SIZE
    ) {
      errors.attachments =
        "Total attachment size cannot exceed 25 MB.";
    }
  }

  // Require at least one submission content type.

  if (
    !notes &&
    links.length === 0 &&
    attachments.length === 0
  ) {
    errors.content =
      "Provide notes, a link or an attachment.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,

    values: {
      notes,
      links,
      attachments,
    },
  };
}

export function isValidTaskSubmission(submission) {
  if (!isObject(submission)) {
    return false;
  }

  if (
    !isNonEmptyString(submission.id) ||
    !isNonEmptyString(submission.workspaceId) ||
    !isNonEmptyString(submission.projectId) ||
    !isNonEmptyString(submission.taskId) ||
    !isNonEmptyString(submission.submittedBy) ||
    !Number.isSafeInteger(submission.attempt) ||
    submission.attempt < 1 ||
    !isValidTaskTimestamp(submission.submittedAt) ||
    !Object.values(TASK_SUBMISSION_STATUS).includes(
      submission.status
    ) ||
    typeof submission.notes !== "string" ||
    !Array.isArray(submission.links) ||
    !Array.isArray(submission.attachments)
  ) {
    return false;
  }

  const validation =
    validateTaskSubmissionInput(submission);

  return (
    validation.isValid &&
    submission.notes === validation.values.notes &&
    submission.links.every(
      (link, index) =>
        link === validation.values.links[index]
    )
  );
}

export function validateTaskSubmissions(
  submissions,
  tasks
) {
  if (
    !Array.isArray(submissions) ||
    !Array.isArray(tasks)
  ) {
    return false;
  }

  const tasksById = new Map(
    tasks.map((task) => [task.id, task])
  );

  const submissionIds = new Set();
  const attemptKeys = new Set();
  const attachmentIds = new Set();

  for (const submission of submissions) {
    if (!isValidTaskSubmission(submission)) {
      return false;
    }

    if (submissionIds.has(submission.id)) {
      return false;
    }

    const task = tasksById.get(submission.taskId);

    if (
      !task ||
      task.workspaceId !== submission.workspaceId ||
      task.projectId !== submission.projectId
    ) {
      return false;
    }

    const attemptKey = JSON.stringify([
      submission.taskId,
      submission.submittedBy,
      submission.attempt,
    ]);

    if (attemptKeys.has(attemptKey)) {
      return false;
    }

    for (const attachment of submission.attachments) {
      if (attachmentIds.has(attachment.id)) {
        return false;
      }

      attachmentIds.add(attachment.id);
    }

    submissionIds.add(submission.id);
    attemptKeys.add(attemptKey);
  }

  return true;
}