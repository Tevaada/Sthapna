import Link from "next/link";

import {
  CalendarDays,
  CalendarClock,
  ArrowRight,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

import TaskDeadlineBadge from "@/features/tasks/components/TaskDeadlineBadge";
import { TASK_STATUS } from "@/features/tasks/constants/taskConstants";
import { formatTaskDate } from "@/features/tasks/utils/taskFormatting";
import { isValidTaskDate } from "@/features/tasks/utils/taskValidation";

function DeadlineItem({
  task,
  projectName,
  today,
  workspaceId,
}) {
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
          <Link
            href={`/workspaces/${workspaceId}/tasks?task=${encodeURIComponent(task.id)}`}
            className="rounded-sm hover:text-primary hover:underline"
          >
            {task.title}
          </Link>
        </h3>

        <p className="mt-1 wrap-break-word text-xs text-muted">
          {projectName}
        </p>

        <time
          dateTime={task.dueDate}
          className="mt-2 block text-xs text-muted"
        >
          {formatTaskDate(task.dueDate)}
        </time>

        <div className="mt-2 flex flex-wrap gap-2">
          <TaskDeadlineBadge
            task={task}
            today={today}
            className="max-w-full whitespace-normal"
          />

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
  deadlineToday,
  isManager = false,
  limit = 5,
}) {
  const deadlines = tasks
    .filter(
      (task) =>
        task.status !== TASK_STATUS.COMPLETED &&
        isValidTaskDate(task.dueDate)
    )
    .sort((first, second) =>
      first.dueDate.localeCompare(second.dueDate)
    )
    .slice(0, limit);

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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="dashboard-deadlines-title"
          className="text-xl font-semibold text-foreground"
        >
          {isManager
            ? "Upcoming Deadlines"
            : "My Upcoming Deadlines"}
        </h2>
        <Link href={`/calendar?workspace=${encodeURIComponent(workspaceId)}`} className="text-sm font-medium text-primary hover:underline">
          Open calendar
        </Link>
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
                workspaceId={workspaceId}
                today={deadlineToday}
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
