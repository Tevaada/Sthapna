import { ListTodo } from "lucide-react";

import TaskCard from "./TaskCard";

import { TASK_STATUS } from "../constants/taskConstants";

const columnColors = {
  [TASK_STATUS.PENDING]: "bg-muted",
  [TASK_STATUS.IN_PROGRESS]: "bg-primary",
  [TASK_STATUS.COMPLETED]: "bg-success",
};

export default function TaskColumn({
  status,
  title,
  tasks = [],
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
    <section
      aria-label={`${title} tasks`}
      className="flex min-h-64 min-w-0 flex-col rounded-xl border border-border bg-neutral-soft"
    >
      {/* Column header */}

      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`size-2.5 shrink-0 rounded-full ${
              columnColors[status] ?? "bg-muted"
            }`}
            aria-hidden="true"
          />

          <h2 className="text-sm font-semibold text-foreground">
            {title}
          </h2>
        </div>

        <span
          aria-label={`${tasks.length} tasks`}
          className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted"
        >
          {tasks.length}
        </span>
      </div>

      {/* Column content */}

      <div className="min-w-0 flex-1 space-y-3 p-3">
        {tasks.length === 0 ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-4 text-center">
            <ListTodo
              size={24}
              className="text-muted"
              aria-hidden="true"
            />

            <p className="text-sm font-medium text-muted">
              No tasks
            </p>

            <p className="text-xs text-muted">
              No matching tasks in this status.
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              deadlineToday={deadlineToday}
              key={task.id}
              task={task}
              isManager={isManager}
              actionsDisabled={actionsDisabled}
              statusDisabled={statusDisabled}
              processingTaskId={processingTaskId}
              onStatusChange={onStatusChange}
              onOpenTask={onOpenTask}
              onEditTask={onEditTask}
              onManageAssignees={onManageAssignees}
              onDeleteTask={onDeleteTask}
            />
          ))
        )}
      </div>
    </section>
  );
}