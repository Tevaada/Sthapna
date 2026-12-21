
import {
  ListTodo,
  Clock,
  LoaderCircle,
  CircleCheck,
  AlertCircle,
  CalendarDays,
} from "lucide-react";

import Card from "@/components/ui/Card";

import {
  TASK_STATUS,
} from "../constants/taskConstants";
import {
  calculateTaskDeadlineStatistics,
  TASK_DEADLINE,
} from "../utils/taskDeadline";

// Calculate statistics from authorized tasks.

function calculateTaskStatistics(tasks) {
  return {
    total: tasks.length,

    pending: tasks.filter(
      (task) => task.status === TASK_STATUS.PENDING
    ).length,

    inProgress: tasks.filter(
      (task) => task.status === TASK_STATUS.IN_PROGRESS
    ).length,

    completed: tasks.filter(
      (task) => task.status === TASK_STATUS.COMPLETED
    ).length,
  };
}

// Reusable statistic card.

function TaskStatCard({
  title,
  value,
  icon: Icon,
  iconClassName,
  compact = false,
}) {
  return (
    <Card className={`min-w-0 ${compact ? "p-3" : "p-card"}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <div
          className={`flex shrink-0 items-center justify-center rounded-lg ${compact ? "size-8" : "size-10"} ${iconClassName}`}
        >
          <Icon
            size={compact ? 18 : 20}
            aria-hidden="true"
          />
        </div>
      </div>

      <p className={`font-bold tabular-nums text-foreground ${compact ? "mt-1 text-2xl" : "mt-3 text-3xl"}`}>
        {value}
      </p>
    </Card>
  );
}

// Task statistics collection.

export default function TaskStatistics({
  tasks = [],
  deadlineToday,
}) {
  const statistics =
    calculateTaskStatistics(tasks);

  const deadlineStatistics =
    calculateTaskDeadlineStatistics(tasks, deadlineToday);

  const items = [
    {
      title: "Total Tasks",
      value: statistics.total,
      icon: ListTodo,
      iconClassName:
        "bg-primary-soft text-primary",
    },
    {
      title: "Pending",
      value: statistics.pending,
      icon: Clock,
      iconClassName:
        "bg-neutral-soft text-muted",
    },
    {
      title: "In Progress",
      value: statistics.inProgress,
      icon: LoaderCircle,
      iconClassName:
        "bg-warning-soft text-warning",
    },
    {
      title: "Completed",
      value: statistics.completed,
      icon: CircleCheck,
      iconClassName:
        "bg-success-soft text-success",
    },
  ];

  const deadlineItems = [
    {
      title: "Overdue",
      value: deadlineStatistics[TASK_DEADLINE.OVERDUE],
      icon: AlertCircle,
      iconClassName: "bg-danger-soft text-danger",
    },
    {
      title: "Due Today",
      value: deadlineStatistics[TASK_DEADLINE.DUE_TODAY],
      icon: Clock,
      iconClassName: "bg-warning-soft text-warning",
    },
    {
      title: "Due Soon",
      value: deadlineStatistics[TASK_DEADLINE.DUE_SOON],
      icon: CalendarDays,
      iconClassName: "bg-warning-soft text-warning",
    },
  ];

  return (
    <section aria-label="Task statistics" className="@container space-y-4">
      <div className="grid min-w-0 grid-cols-1 gap-4 @min-[440px]:grid-cols-2 @min-[800px]:grid-cols-4">
        {items.map((item) => (
          <TaskStatCard
            key={item.title}
            {...item}
          />
        ))}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 @min-[480px]:grid-cols-3">
        {deadlineItems.map((item) => (
          <TaskStatCard key={item.title} {...item} compact />
        ))}
      </div>
    </section>
  );
}
