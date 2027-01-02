import {
  AlertCircle,
  Clock,
  CalendarDays,
} from "lucide-react";

import Badge from "@/components/ui/Badge";

import {
  TASK_DEADLINE,
  getTaskDeadlineInfo,
} from "../utils/taskDeadline";

const deadlineConfig = {
  [TASK_DEADLINE.OVERDUE]: {
    variant: "danger",
    icon: AlertCircle,
  },

  [TASK_DEADLINE.DUE_TODAY]: {
    variant: "warning",
    icon: Clock,
  },

  [TASK_DEADLINE.DUE_SOON]: {
    variant: "warning",
    icon: CalendarDays,
  },
};

export default function TaskDeadlineBadge({
  task,
  today,
  className = "",
}) {
  if (!today || !task) {
    return null;
  }

  const deadline = getTaskDeadlineInfo(
    task,
    today
  );

  const config =
    deadlineConfig[deadline.state];

  // Only show actionable deadline warnings.

  if (!config) {
    return null;
  }

  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      className={className}
    >
      <span className="inline-flex items-center gap-1.5">
        <Icon
          size={13}
          className="shrink-0"
          aria-hidden="true"
        />

        {deadline.label}
      </span>
    </Badge>
  );
}