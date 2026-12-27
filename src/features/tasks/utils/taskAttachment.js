import {
  TASK_SUBMISSION_LIMITS,
} from "../constants/taskSubmissionConstants";

import {
  isValidSubmissionAttachment,
} from "./taskSubmissionValidation";

export function prepareTaskAttachments(files = []) {
  if (!Array.isArray(files)) {
    throw new Error("Invalid attachment collection.");
  }

  if (files.length > TASK_SUBMISSION_LIMITS.MAX_ATTACHMENTS) {
    throw new Error("You can attach up to 5 files.");
  }

  const records = files.map((file) => {
    if (
      typeof File === "undefined" ||
      !(file instanceof File)
    ) {
      throw new Error("Invalid attachment file.");
    }

    const metadata = {
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type,
      size: file.size,
    };

    if (!isValidSubmissionAttachment(metadata)) {
      throw new Error(`Invalid attachment: ${file.name}`);
    }

    return {
      ...metadata,
      blob: file,
    };
  });

  const totalSize = records.reduce(
    (total, record) => total + record.size,
    0
  );

  if (
    totalSize >
    TASK_SUBMISSION_LIMITS.MAX_TOTAL_FILE_SIZE
  ) {
    throw new Error("Total attachment size cannot exceed 25 MB.");
  }

  return {
    records,

    attachments: records.map(
      ({ id, name, type, size }) => ({
        id,
        name,
        type,
        size,
      })
    ),
  };
}

export function formatAttachmentSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "Unknown size";
  }

  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}