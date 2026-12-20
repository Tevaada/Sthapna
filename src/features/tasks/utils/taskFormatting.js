
import {
  isValidTaskDate,
} from "./taskValidation";

export function formatTaskDate(date) {
  if (!date || !isValidTaskDate(date)) {
    return "No due date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(
    new Date(`${date}T00:00:00Z`)
  );
}
