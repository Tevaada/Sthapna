export const PROJECT_STATUS = Object.freeze({
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
});

export const PROJECT_STATUS_OPTIONS = [
  {
    label: "Pending",
    value: PROJECT_STATUS.PENDING,
  },
  {
    label: "In Progress",
    value: PROJECT_STATUS.IN_PROGRESS,
  },
  {
    label: "Completed",
    value: PROJECT_STATUS.COMPLETED,
  },
];

export const PROJECT_LIMITS = Object.freeze({
  NAME_MIN_LENGTH: 3,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 200,
});

export const PROJECT_DEFAULTS = Object.freeze({
  status: PROJECT_STATUS.PENDING,
  progress: 0,
  startDate: null,
  dueDate: null,
});