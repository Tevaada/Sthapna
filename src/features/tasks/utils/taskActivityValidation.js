import {
  TASK_ACTIVITY_TYPE,
} from "../constants/taskActivityConstants";

import {
  TASK_LIMITS,
} from "../constants/taskConstants";

import {
  isValidTaskTimestamp,
  isValidTaskDate,
  isValidTaskStatus,
  isValidTaskPriority,
} from "./taskValidation";

const ACTIVITY_FIELDS = Object.freeze({
  [TASK_ACTIVITY_TYPE.CREATED]: [],
  [TASK_ACTIVITY_TYPE.SUBMISSION_CREATED]: [],
  [TASK_ACTIVITY_TYPE.SUBMISSION_REVIEWED]: [],
  [TASK_ACTIVITY_TYPE.UPDATED]: [
    "title",
    "description",
    "startDate",
  ],
  [TASK_ACTIVITY_TYPE.STATUS_CHANGED]: ["status"],
  [TASK_ACTIVITY_TYPE.PRIORITY_CHANGED]: ["priority"],
  [TASK_ACTIVITY_TYPE.DEADLINE_CHANGED]: ["dueDate"],
  [TASK_ACTIVITY_TYPE.ASSIGNEE_ADDED]: ["assigneeId"],
  [TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED]: ["assigneeId"],
});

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

function isValidFieldValue(field, value) {
  switch (field) {
    case "title":
      return (
        typeof value === "string" &&
        value.length >= TASK_LIMITS.TITLE_MIN_LENGTH &&
        value.length <= TASK_LIMITS.TITLE_MAX_LENGTH
      );

    case "description":
      return (
        typeof value === "string" &&
        value.length <= TASK_LIMITS.DESCRIPTION_MAX_LENGTH
      );

    case "status":
      return isValidTaskStatus(value);

    case "priority":
      return isValidTaskPriority(value);

    case "startDate":
    case "dueDate":
      return value === null || isValidTaskDate(value);

    case "assigneeId":
      return value === null || isNonEmptyString(value);

    default:
      return false;
  }
}

function isValidChange(change, type) {
  if (!isObject(change)) return false;

  const { field, previousValue, newValue } = change;

  if (!ACTIVITY_FIELDS[type].includes(field)) {
    return false;
  }

  if (
    !isValidFieldValue(field, previousValue) ||
    !isValidFieldValue(field, newValue) ||
    previousValue === newValue
  ) {
    return false;
  }

  if (type === TASK_ACTIVITY_TYPE.ASSIGNEE_ADDED) {
    return (
      previousValue === null &&
      isNonEmptyString(newValue)
    );
  }

  if (type === TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED) {
    return (
      isNonEmptyString(previousValue) &&
      newValue === null
    );
  }

  return true;
}

export function isValidTaskActivity(activity) {
  if (!isObject(activity)) return false;

  if (
    !isNonEmptyString(activity.id) ||
    !isNonEmptyString(activity.workspaceId) ||
    !isNonEmptyString(activity.projectId) ||
    !isNonEmptyString(activity.taskId) ||
    !isNonEmptyString(activity.actorId) ||
    !isValidTaskTimestamp(activity.createdAt) ||
    !Object.hasOwn(ACTIVITY_FIELDS, activity.type) ||
    !Array.isArray(activity.changes)
  ) {
    return false;
  }

  if (
    activity.type === TASK_ACTIVITY_TYPE.CREATED ||
    activity.type === TASK_ACTIVITY_TYPE.SUBMISSION_CREATED ||
    activity.type === TASK_ACTIVITY_TYPE.SUBMISSION_REVIEWED
  ) {
    return activity.changes.length === 0;
  }

  if (activity.changes.length === 0) {
    return false;
  }

  const fields = new Set();

  for (const change of activity.changes) {
    if (!isValidChange(change, activity.type)) {
      return false;
    }

    if (fields.has(change.field)) {
      return false;
    }

    fields.add(change.field);
  }

  return true;
}

export function validateTaskActivities(
  activities,
  tasks
) {
  if (
    !Array.isArray(activities) ||
    !Array.isArray(tasks)
  ) {
    return false;
  }

  const tasksById = new Map(
    tasks.map((task) => [task.id, task])
  );

  const activityIds = new Set();

  for (const activity of activities) {
    if (!isValidTaskActivity(activity)) {
      return false;
    }

    if (activityIds.has(activity.id)) {
      return false;
    }

    const task = tasksById.get(activity.taskId);

    if (
      !task ||
      task.workspaceId !== activity.workspaceId ||
      task.projectId !== activity.projectId
    ) {
      return false;
    }

    activityIds.add(activity.id);
  }

  return true;
}
