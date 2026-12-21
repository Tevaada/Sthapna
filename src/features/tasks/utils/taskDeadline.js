import {
  TASK_STATUS,
} from "../constants/taskConstants";

import {
  isValidTaskDate,
} from "./taskValidation";

// ==========================================
// DEADLINE STATES
// ==========================================

export const TASK_DEADLINE = Object.freeze({
  OVERDUE: "overdue",
  DUE_TODAY: "due_today",
  DUE_SOON: "due_soon",
  UPCOMING: "upcoming",
  COMPLETED: "completed",
  NO_DEADLINE: "no_deadline",
  UNKNOWN: "unknown",
});

export const DUE_SOON_DAYS = 3;

const MILLISECONDS_PER_DAY = 86400000;

// ==========================================
// LOCAL CALENDAR DATE
// ==========================================

export function getLocalDateKey(
  date = new Date()
) {
  if (
    !(date instanceof Date) ||
    !Number.isFinite(date.getTime())
  ) {
    return null;
  }

  const year = String(
    date.getFullYear()
  ).padStart(4, "0");

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ==========================================
// DATE VALIDATION
// ==========================================

function isValidDateKey(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isValidTaskDate(value)
  );
}

// ==========================================
// CALCULATE CALENDAR DAY DIFFERENCE
// ==========================================

export function getDeadlineDaysRemaining(
  dueDate,
  today
) {
  if (
    !isValidDateKey(dueDate) ||
    !isValidDateKey(today)
  ) {
    return null;
  }

  const dueTimestamp = Date.parse(
    `${dueDate}T00:00:00Z`
  );

  const todayTimestamp = Date.parse(
    `${today}T00:00:00Z`
  );

  return (
    (dueTimestamp - todayTimestamp) /
    MILLISECONDS_PER_DAY
  );
}

// ==========================================
// DETERMINE TASK DEADLINE
// ==========================================

export function getTaskDeadlineInfo(
  task,
  today
) {
  if (!task) {
    return {
      state: TASK_DEADLINE.UNKNOWN,
      daysRemaining: null,
      label: "Deadline unavailable",
    };
  }

  // Completed tasks are not overdue.

  if (task.status === TASK_STATUS.COMPLETED) {
    return {
      state: TASK_DEADLINE.COMPLETED,
      daysRemaining: null,
      label: "Completed",
    };
  }

  // A deadline is optional.

  if (!task.dueDate) {
    return {
      state: TASK_DEADLINE.NO_DEADLINE,
      daysRemaining: null,
      label: "No deadline",
    };
  }

  const daysRemaining =
    getDeadlineDaysRemaining(
      task.dueDate,
      today
    );

  if (daysRemaining === null) {
    return {
      state: TASK_DEADLINE.UNKNOWN,
      daysRemaining: null,
      label: "Deadline unavailable",
    };
  }

  // Overdue tasks.

  if (daysRemaining < 0) {
    const overdueDays = Math.abs(
      daysRemaining
    );

    return {
      state: TASK_DEADLINE.OVERDUE,
      daysRemaining,

      label:
        overdueDays === 1
          ? "1 day overdue"
          : `${overdueDays} days overdue`,
    };
  }

  // Tasks due today.

  if (daysRemaining === 0) {
    return {
      state: TASK_DEADLINE.DUE_TODAY,
      daysRemaining,
      label: "Due today",
    };
  }

  // Tasks approaching their deadline.

  if (daysRemaining <= DUE_SOON_DAYS) {
    return {
      state: TASK_DEADLINE.DUE_SOON,
      daysRemaining,

      label:
        daysRemaining === 1
          ? "Due tomorrow"
          : `Due in ${daysRemaining} days`,
    };
  }

  // Future tasks.

  return {
    state: TASK_DEADLINE.UPCOMING,
    daysRemaining,
    label: `Due in ${daysRemaining} days`,
  };
}

export function calculateTaskDeadlineStatistics(tasks, today) {
  const statistics = {
    [TASK_DEADLINE.OVERDUE]: 0,
    [TASK_DEADLINE.DUE_TODAY]: 0,
    [TASK_DEADLINE.DUE_SOON]: 0,
    [TASK_DEADLINE.UPCOMING]: 0,
    [TASK_DEADLINE.NO_DEADLINE]: 0,
  };

  for (const task of tasks) {
    const { state } = getTaskDeadlineInfo(task, today);

    if (Object.hasOwn(statistics, state)) {
      statistics[state] += 1;
    }
  }

  return statistics;
}
