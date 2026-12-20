
export const TASK_STATUS = Object.freeze({
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
});

export const TASK_STATUS_OPTIONS = [
  {
    label: "Pending",
    value: TASK_STATUS.PENDING,
  },
  {
    label: "In Progress",
    value: TASK_STATUS.IN_PROGRESS,
  },
  {
    label: "Completed",
    value: TASK_STATUS.COMPLETED,
  },
];

export const TASK_PRIORITY = Object.freeze({
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
});

export const TASK_PRIORITY_OPTIONS = [
  {
    label: "Low",
    value: TASK_PRIORITY.LOW,
  },
  {
    label: "Medium",
    value: TASK_PRIORITY.MEDIUM,
  },
  {
    label: "High",
    value: TASK_PRIORITY.HIGH,
  },
];

export const TASK_LIMITS = Object.freeze({
  TITLE_MIN_LENGTH: 3,
  TITLE_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
});

export const TASK_DEFAULTS = Object.freeze({
  status: TASK_STATUS.PENDING,
  priority: TASK_PRIORITY.MEDIUM,
  startDate: null,
  dueDate: null,
});

export const TASK_STATUS_CONFIG = Object.freeze({
  [TASK_STATUS.PENDING]: {
    label: "Pending",
    variant: "default",
  },
  [TASK_STATUS.IN_PROGRESS]: {
    label: "In Progress",
    variant: "primary",
  },
  [TASK_STATUS.COMPLETED]: {
    label: "Completed",
    variant: "success",
  },
});

export const TASK_PRIORITY_CONFIG = Object.freeze({
  [TASK_PRIORITY.LOW]: {
    label: "Low",
    variant: "success",
  },
  [TASK_PRIORITY.MEDIUM]: {
    label: "Medium",
    variant: "warning",
  },
  [TASK_PRIORITY.HIGH]: {
    label: "High",
    variant: "danger",
  },
});
