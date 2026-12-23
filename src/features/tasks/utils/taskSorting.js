import {
  TASK_SORT,
  TASK_PRIORITY,
} from "../constants/taskConstants";

import { isValidTaskDate, isValidTaskTimestamp } from "./taskValidation";

const PRIORITY_ORDER = Object.freeze({
  [TASK_PRIORITY.HIGH]: 0,
  [TASK_PRIORITY.MEDIUM]: 1,
  [TASK_PRIORITY.LOW]: 2,
});

const titleCollator = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

function compareDates(first, second, descending = false) {
  if (first === null && second === null) return 0;
  if (first === null) return 1;
  if (second === null) return -1;

  return descending
    ? Date.parse(second) - Date.parse(first)
    : Date.parse(first) - Date.parse(second);
}

function getCreatedAt(task) {
  return isValidTaskTimestamp(task.createdAt) ? task.createdAt : null;
}

function compareTitles(first, second) {
  return titleCollator.compare(
    first.title ?? "",
    second.title ?? ""
  );
}

function compareDueDates(first, second) {
  const firstDate = isValidTaskDate(first.dueDate)
    ? first.dueDate
    : null;

  const secondDate = isValidTaskDate(second.dueDate)
    ? second.dueDate
    : null;

  return compareDates(firstDate, secondDate);
}

function getPriorityRank(priority) {
  return Object.hasOwn(PRIORITY_ORDER, priority)
    ? PRIORITY_ORDER[priority]
    : Number.MAX_SAFE_INTEGER;
}

function comparePriority(first, second) {
  return (
    getPriorityRank(first.priority) -
    getPriorityRank(second.priority)
  );
}

export function sortTasks(
  tasks = [],
  sortBy = TASK_SORT.DEFAULT
) {
  const sortedTasks = [...tasks];

  switch (sortBy) {
    case TASK_SORT.NEWEST:
      return sortedTasks.sort((first, second) =>
        compareDates(
          getCreatedAt(first),
          getCreatedAt(second),
          true
        )
      );

    case TASK_SORT.OLDEST:
      return sortedTasks.sort((first, second) =>
        compareDates(
          getCreatedAt(first),
          getCreatedAt(second)
        )
      );

    case TASK_SORT.DUE_DATE:
      return sortedTasks.sort(compareDueDates);

    case TASK_SORT.PRIORITY:
      return sortedTasks.sort(comparePriority);

    case TASK_SORT.TITLE_ASC:
      return sortedTasks.sort(compareTitles);

    case TASK_SORT.TITLE_DESC:
      return sortedTasks.sort((first, second) =>
        compareTitles(second, first)
      );

    default:
      return sortedTasks;
  }
}
