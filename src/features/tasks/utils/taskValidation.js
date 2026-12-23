
import {
  TASK_STATUS,
  TASK_PRIORITY,
  TASK_LIMITS,
  TASK_DEFAULTS,
} from "../constants/taskConstants";

export function isValidTaskDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date.toISOString().slice(0, 10) === value;
}

export function isValidTaskTimestamp(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    isValidTaskDate(value.slice(0, 10)) &&
    Number.isFinite(Date.parse(value))
  );
}

export function isValidTaskStatus(status) {
  return Object.values(TASK_STATUS).includes(status);
}

export function isValidTaskPriority(priority) {
  return Object.values(TASK_PRIORITY).includes(priority);
}

export function validateTaskData(taskData = {}) {
  const errors = {};

  const data =
    taskData &&
    typeof taskData === "object" &&
    !Array.isArray(taskData)
      ? taskData
      : {};

  const title =
    typeof data.title === "string"
      ? data.title.trim()
      : "";

  const description =
    typeof data.description === "string"
      ? data.description.trim()
      : "";

  const projectId =
    typeof data.projectId === "string"
      ? data.projectId.trim()
      : "";

  const status =
    data.status === undefined
      ? TASK_DEFAULTS.status
      : data.status;

  const priority =
    data.priority === undefined
      ? TASK_DEFAULTS.priority
      : data.priority;

  const startDate =
    data.startDate === "" || data.startDate == null
      ? null
      : data.startDate;

  const dueDate =
    data.dueDate === "" || data.dueDate == null
      ? null
      : data.dueDate;

  // Validate project
  if (!projectId) {
    errors.projectId = "Please select a project.";
  }

  // Validate title
  if (!title) {
    errors.title = "Task title is required.";
  } else if (title.length < TASK_LIMITS.TITLE_MIN_LENGTH) {
    errors.title =
      `Task title must be at least ${TASK_LIMITS.TITLE_MIN_LENGTH} characters.`;
  } else if (title.length > TASK_LIMITS.TITLE_MAX_LENGTH) {
    errors.title =
      `Task title cannot exceed ${TASK_LIMITS.TITLE_MAX_LENGTH} characters.`;
  }

  // Validate description
  if (
    data.description != null &&
    typeof data.description !== "string"
  ) {
    errors.description = "Invalid task description.";
  } else if (
    description.length > TASK_LIMITS.DESCRIPTION_MAX_LENGTH
  ) {
    errors.description =
      `Description cannot exceed ${TASK_LIMITS.DESCRIPTION_MAX_LENGTH} characters.`;
  }

  // Validate status
  if (!isValidTaskStatus(status)) {
    errors.status = "Invalid task status.";
  }

  // Validate priority
  if (!isValidTaskPriority(priority)) {
    errors.priority = "Invalid task priority.";
  }

  // Validate start date
  if (startDate !== null && !isValidTaskDate(startDate)) {
    errors.startDate = "Please enter a valid start date.";
  }

  // Validate due date
  if (dueDate !== null && !isValidTaskDate(dueDate)) {
    errors.dueDate = "Please enter a valid due date.";
  }

  // Validate date relationship
  if (
    startDate !== null &&
    dueDate !== null &&
    !errors.startDate &&
    !errors.dueDate &&
    dueDate < startDate
  ) {
    errors.dueDate =
      "Due date cannot be earlier than the start date.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    values: {
      projectId,
      title,
      description,
      status,
      priority,
      startDate,
      dueDate,
    },
  };
}
