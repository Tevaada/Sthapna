
import {
  ListTodo,
  Clock,
  LoaderCircle,
  CircleCheck,
} from "lucide-react";

import Card from "@/components/ui/Card";

import {
  TASK_STATUS,
} from "../constants/taskConstants";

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
}) {
  return (
    <Card className="min-w-0 p-card">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${iconClassName}`}
        >
          <Icon
            size={20}
            aria-hidden="true"
          />
        </div>
      </div>

      <p className="mt-3 text-3xl font-bold tabular-nums text-foreground">
        {value}
      </p>
    </Card>
  );
}

// Task statistics collection.

export default function TaskStatistics({
  tasks = [],
}) {
  const statistics =
    calculateTaskStatistics(tasks);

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

  return (
    <section aria-label="Task statistics">
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <TaskStatCard
            key={item.title}
            {...item}
          />
        ))}
      </div>
    </section>
  );
}
