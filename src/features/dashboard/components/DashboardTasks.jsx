import Link from "next/link";

import {
  ArrowRight,
  ListTodo,
  CircleCheck,
  Clock,
  CircleDashed,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import Card from "@/components/ui/Card";
import {
  calculateTaskDeadlineStatistics,
  TASK_DEADLINE,
} from "@/features/tasks/utils/taskDeadline";

export default function DashboardTasks({
  workspaceId,
  summary,
  tasks = [],
  deadlineToday,
  isManager = false,
}) {
  const statuses = [
    {
      title: "Total Tasks",
      value: summary.total,
      icon: ListTodo,
      className: "bg-neutral-soft text-foreground",
    },
    {
      title: "Completed",
      value: summary.completed,
      icon: CircleCheck,
      className: "bg-success-soft text-success",
    },
    {
      title: "In Progress",
      value: summary.inProgress,
      icon: Clock,
      className: "bg-primary-soft text-primary",
    },
    {
      title: "Pending",
      value: summary.pending,
      icon: CircleDashed,
      className: "bg-warning-soft text-warning",
    },
  ];

  const deadlineStatistics = calculateTaskDeadlineStatistics(tasks, deadlineToday);

  const deadlines = [
    {
      title: "Overdue",
      value: deadlineStatistics[TASK_DEADLINE.OVERDUE],
      icon: AlertCircle,
      className: "bg-danger-soft text-danger",
    },
    {
      title: "Due Today",
      value: deadlineStatistics[TASK_DEADLINE.DUE_TODAY],
      icon: Clock,
      className: "bg-warning-soft text-warning",
    },
    {
      title: "Due Soon",
      value: deadlineStatistics[TASK_DEADLINE.DUE_SOON],
      icon: CalendarDays,
      className: "bg-warning-soft text-warning",
    },
  ];

  const progress = Math.min(
    100,
    Math.max(0, summary.completionRate)
  );

  return (
    <section
      aria-labelledby="task-overview-title"
      className="mt-8 @lg:mt-section"
    >
      {/* Section Header */}

      <div
        className="
          mb-4 flex flex-col gap-3
          @lg:flex-row
          @lg:items-center
          @lg:justify-between
        "
      >
        <div>
          <h2
            id="task-overview-title"
            className="text-xl font-semibold text-foreground"
          >
            {isManager
              ? "Task Overview"
              : "My Task Overview"}
          </h2>

          <p className="mt-1 text-sm text-muted">
            {isManager
              ? "Track workspace tasks and completion."
              : "Track your assigned tasks and personal progress."}
          </p>
        </div>

        <Link
          href={`/workspaces/${workspaceId}/tasks`}
          className="
            inline-flex w-fit items-center gap-2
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
      </div>

      <Card className="p-4 sm:p-card">
        {/* Task Status Summary */}

        <div
          className="
            grid grid-cols-1 gap-3
            @lg:grid-cols-2
            @5xl:grid-cols-4
          "
        >
          {statuses.map((status) => {
            const Icon = status.icon;

            return (
              <div
                key={status.title}
                className={`
                  rounded-lg p-4
                  ${status.className}
                `}
              >
                <Icon
                  size={22}
                  aria-hidden="true"
                />

                <p className="mt-2 text-center text-2xl font-bold tabular-nums">
                  {status.value}
                </p>

                <p className="mt-1 text-center text-sm font-medium">
                  {status.title}
                </p>
              </div>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Deadline statistics"
          className="mt-3 grid min-w-0 grid-cols-1 gap-3 @min-[560px]:grid-cols-3"
        >
          {deadlines.map(({ title, value, icon: Icon, className }) => (
            <div key={title} className={`min-w-0 rounded-lg p-3 ${className}`}>
              <div className="flex items-center gap-2">
                <Icon size={18} className="shrink-0" aria-hidden="true" />
                <p className="text-sm font-medium">{title}</p>
              </div>
              <p className="mt-2 text-center text-2xl font-bold tabular-nums">
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* Task Completion Rate */}

        <div
          className="
            mt-6 rounded-lg border
            border-border p-4
          "
        >
          <div
            className="
              mb-3 flex items-center
              justify-between gap-3
            "
          >
            <h3 className="text-sm font-semibold text-foreground">
              {isManager
                ? "Task Completion Rate"
                : "My Task Completion Rate"}
            </h3>

            <span className="text-xl font-bold text-success tabular-nums">
              {progress}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-label={
              isManager
                ? "Task completion rate"
                : "My task completion rate"
            }
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="
              h-2.5 w-full overflow-hidden
              rounded-full bg-neutral-soft
            "
          >
            <div
              className="
                h-full rounded-full bg-success
                transition-all duration-300
              "
              style={{
                width: `${progress}%`,
              }}
            />
          </div>

          <p className="mt-3 text-xs text-muted">
            {summary.total === 0
              ? isManager
                ? "No tasks available in this workspace."
                : "You have no assigned tasks yet."
              : `${summary.completed} of ${summary.total} tasks completed.`}
          </p>
        </div>
      </Card>
    </section>
  );
}
