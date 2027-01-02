export const TASK_ACTIVITY_TYPE = Object.freeze({
  CREATED: "task.created",
  SUBMISSION_CREATED: "task.submission_created",
  SUBMISSION_REVIEWED: "task.submission_reviewed",
  UPDATED: "task.updated",
  STATUS_CHANGED: "task.status_changed",
  PRIORITY_CHANGED: "task.priority_changed",
  DEADLINE_CHANGED: "task.deadline_changed",
  ASSIGNEE_ADDED: "task.assignee_added",
  ASSIGNEE_REMOVED: "task.assignee_removed",
});

export const TASK_ACTIVITY_CONFIG = Object.freeze({
  [TASK_ACTIVITY_TYPE.SUBMISSION_REVIEWED]: {
    label: "Submission reviewed",
    variant: "primary",
  },

  [TASK_ACTIVITY_TYPE.SUBMISSION_CREATED]: {
    label: "Work submitted",
    variant: "success",
  },

  [TASK_ACTIVITY_TYPE.CREATED]: {
    label: "Task created",
    variant: "success",
  },

  [TASK_ACTIVITY_TYPE.UPDATED]: {
    label: "Task updated",
    variant: "primary",
  },

  [TASK_ACTIVITY_TYPE.STATUS_CHANGED]: {
    label: "Status changed",
    variant: "primary",
  },

  [TASK_ACTIVITY_TYPE.PRIORITY_CHANGED]: {
    label: "Priority changed",
    variant: "warning",
  },

  [TASK_ACTIVITY_TYPE.DEADLINE_CHANGED]: {
    label: "Deadline changed",
    variant: "warning",
  },

  [TASK_ACTIVITY_TYPE.ASSIGNEE_ADDED]: {
    label: "Member assigned",
    variant: "success",
  },

  [TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED]: {
    label: "Member removed",
    variant: "danger",
  },
});

export const TASK_ACTIVITY_SCHEMA_VERSION = 1;

export const TASK_ACTIVITY_DEFAULTS = Object.freeze({
  PAGE_SIZE: 20,
});
