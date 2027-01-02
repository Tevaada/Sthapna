const DAY = 86400000;
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function dateFromKey(key) {
  return new Date(`${key}T00:00:00Z`);
}

export function addCalendarDays(key, days) {
  return new Date(dateFromKey(key).getTime() + days * DAY).toISOString().slice(0, 10);
}

export function monday(key) {
  return addCalendarDays(key, -((dateFromKey(key).getUTCDay() + 6) % 7));
}

export function shiftMonth(key, months) {
  const date = dateFromKey(key.slice(0, 7) + "-01");
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 10);
}

export function calendarDays(key, view) {
  const first = view === "month" ? monday(key.slice(0, 7) + "-01") : view === "week" ? monday(key) : key;
  const last = view === "month" ? addCalendarDays(monday(addCalendarDays(shiftMonth(key, 1), -1)), 6) :
    addCalendarDays(first, view === "week" ? 6 : 29);
  const result = [];
  for (let day = first; day <= last; day = addCalendarDays(day, 1)) result.push(day);
  return result;
}

export function calendarLabel(key, options) {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: "UTC" }).format(dateFromKey(key));
}
