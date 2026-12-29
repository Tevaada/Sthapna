import {
  CalendarDays,
  Folder,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

import {
  TASK_STATUS_CONFIG,
  TASK_PRIORITY_CONFIG,
} from "../constants/taskConstants";

import { formatTaskDate } from "../utils/taskFormatting";
import { openTaskFromSurface } from "../utils/openTaskFromSurface";

import TaskAssignees from "./TaskAssignees";
import TaskStatusSelect from "./TaskStatusSelect";
import TaskActions from "./TaskActions";
import TaskDeadlineBadge from "./TaskDeadlineBadge";

export default function TaskCard({
  task,
  deadlineToday,
  isManager = false,
  actionsDisabled = false,
  statusDisabled = false,
  processingTaskId = null,
  onStatusChange,
  onOpenTask,
  onEditTask,
  onManageAssignees,
  onDeleteTask,
}) {
  return (
    <Card className="min-w-0 transition-shadow hover:border-primary/35 hover:shadow-md focus-within:border-primary">
      <article className="min-w-0 cursor-pointer space-y-3 p-4" onClick={openTaskFromSurface}>

        {/* Project and task actions */}

        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 text-xs text-muted">
            <Folder
              size={15}
              className="shrink-0"
              aria-hidden="true"
            />

            <span
              className="truncate"
              title={task.projectName}
            >
              {task.projectName}
            </span>
          </div>

          <TaskActions
            task={task}
            isManager={isManager}
            disabled={actionsDisabled}
            onOpenTask={onOpenTask}
            onEditTask={onEditTask}
            onManageAssignees={onManageAssignees}
            onDeleteTask={onDeleteTask}
          />
        </div>

        {/* Task title */}

        <h3 className="text-sm font-semibold">
          <button
            type="button"
            aria-haspopup="dialog"
            data-task-focus={`details:${task.id}`}
            onClick={(event) =>
              onOpenTask(task.id, event.currentTarget)
            }
            className="
              max-w-full cursor-pointer rounded-sm
              text-left wrap-break-word text-foreground
              transition-colors hover:text-primary
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-primary
            "
          >
            {task.title}
          </button>
        </h3>

        {/* Description */}

        {task.description && (
          <p className="line-clamp-2 wrap-break-word text-xs leading-relaxed text-muted">
            {task.description}
          </p>
        )}

        {/* Status and priority */}

        <div className="flex flex-wrap items-center gap-2">
          {typeof onStatusChange === "function" ? (
            <TaskStatusSelect
              taskId={task.id}
              status={task.status}
              label={`Status for ${task.title}`}
              disabled={statusDisabled}
              isProcessing={processingTaskId === task.id}
              onChange={(status, trigger) =>
                onStatusChange(task.id, status, trigger)
              }
            />
          ) : (
            <Badge
              variant={
                TASK_STATUS_CONFIG[task.status]?.variant ??
                "default"
              }
            >
              {task.status}
            </Badge>
          )}

          <Badge
            variant={
              TASK_PRIORITY_CONFIG[task.priority]?.variant ??
              "default"
            }
          >
            {task.priority}
          </Badge>

          <TaskDeadlineBadge
            task={task}
            today={deadlineToday}
          />
        </div>

        {/* Task footer */}

        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <CalendarDays
              size={15}
              className="shrink-0"
              aria-hidden="true"
            />

            <span>
              {formatTaskDate(task.dueDate)}
            </span>
          </div>

          <TaskAssignees
            assignees={task.assignees}
          />
        </div>
      </article>
    </Card>
  );
}
