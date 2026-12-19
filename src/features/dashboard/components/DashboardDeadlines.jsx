import Link from "next/link";

import {
  CalendarDays,
  CalendarClock,
  ArrowRight,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

function getToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Phnom_Penh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value;

  return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
}

function getDeadlineInformation(dueDate, today) {
  const difference = Math.round(
    (
      Date.parse(`${dueDate}T00:00:00Z`) -
      Date.parse(`${today}T00:00:00Z`)
    ) / 86400000
  );

  if (difference < 0) {
    const days = Math.abs(difference);

    return {
      label: `${days} ${days === 1 ? "day" : "days"} overdue`,
      variant: "danger",
    };
  }

  if (difference === 0) {
    return {
      label: "Due today",
      variant: "danger",
    };
  }

  if (difference === 1) {
    return {
      label: "Due tomorrow",
      variant: "warning",
    };
  }

  if (difference <= 3) {
    return {
      label: `Due in ${difference} days`,
      variant: "warning",
    };
  }

  return {
    label: `Due in ${difference} days`,
    variant: "outline",
  };
}

function formatDueDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00Z`));
}

function isValidDueDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function DeadlineItem({
  task,
  projectName,
  today,
}) {
  const deadline = getDeadlineInformation(
    task.dueDate,
    today
  );

  return (
    <li
      className="
        flex items-start gap-3 py-4
        first:pt-0 last:pb-0
      "
    >
      <div
        className="
          flex h-10 w-10 shrink-0
          items-center justify-center
          rounded-lg bg-primary-soft
          text-primary
        "
      >
        <CalendarClock
          size={20}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="wrap-break-word text-sm font-semibold text-foreground">
          {task.title}
        </h3>

        <p className="mt-1 wrap-break-word text-xs text-muted">
          {projectName}
        </p>

        <time
          dateTime={task.dueDate}
          className="mt-2 block text-xs text-muted"
        >
          {formatDueDate(task.dueDate)}
        </time>

        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant={deadline.variant}>
            {deadline.label}
          </Badge>

          <Badge
            variant={
              task.priority === "High"
                ? "danger"
                : task.priority === "Medium"
                  ? "warning"
                  : "outline"
            }
          >
            {task.priority} Priority
          </Badge>
        </div>
      </div>
    </li>
  );
}

export default function DashboardDeadlines({
  workspaceId,
  tasks = [],
  projects = [],
  isManager = false,
}) {
  const today = getToday();

  const deadlines = tasks
    .filter(
      (task) =>
        task.status !== "Completed" &&
        isValidDueDate(task.dueDate)
    )
    .sort((first, second) =>
      first.dueDate.localeCompare(second.dueDate)
    )
    .slice(0, 5);

  const projectNames = new Map(
    projects.map((project) => [
      project.id,
      project.name,
    ])
  );

  return (
    <section
      aria-labelledby="dashboard-deadlines-title"
      className="min-w-0"
    >
      {/* Section Header */}

      <div className="mb-4">
        <h2
          id="dashboard-deadlines-title"
          className="text-xl font-semibold text-foreground"
        >
          {isManager
            ? "Upcoming Deadlines"
            : "My Upcoming Deadlines"}
        </h2>

        <p className="mt-1 text-sm text-muted">
          {isManager
            ? "Monitor upcoming and overdue workspace tasks."
            : "Stay on track with your assigned tasks."}
        </p>
      </div>

      <Card className="p-4 sm:p-card">
        {deadlines.length === 0 ? (
          <div
            className="
              flex min-h-48 flex-col
              items-center justify-center
              text-center
            "
          >
            <div
              className="
                mb-4 flex h-12 w-12
                items-center justify-center
                rounded-lg bg-neutral-soft
                text-muted
              "
            >
              <CalendarDays
                size={24}
                aria-hidden="true"
              />
            </div>

            <h3 className="font-semibold text-foreground">
              No upcoming deadlines
            </h3>

            <p className="mt-2 max-w-sm text-sm text-muted">
              {isManager
                ? "Workspace task deadlines will appear here."
                : "You have no outstanding assigned tasks with deadlines."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {deadlines.map((task) => (
              <DeadlineItem
                key={task.id}
                task={task}
                today={today}
                projectName={
                  projectNames.get(task.projectId) ??
                  "Unknown project"
                }
              />
            ))}
          </ul>
        )}

        <Link
          href={`/workspaces/${workspaceId}/tasks`}
          className="
            mt-5 inline-flex items-center gap-2
            text-sm font-medium text-primary
            hover:text-primary-hover
          "
        >
          {isManager
            ? "View All Tasks"
            : "View My Tasks"}

          <ArrowRight
            size={16}
            aria-hidden="true"
          />
        </Link>
      </Card>
    </section>
  );
}
