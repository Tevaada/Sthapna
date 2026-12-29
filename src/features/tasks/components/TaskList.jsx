import {
  CalendarDays,
  Folder,
  ListTodo,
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

const columns = [
  "Task name",
  "Priority",
  "Status",
  "Due date",
  "Assignees",
];

const headerClassName =
  "px-4 py-3 text-left text-xs font-semibold text-muted";

const cellClassName =
  "px-4 py-4 align-middle text-sm";

// ==========================================
// TASK NAME
// ==========================================

function TaskName({ task, onOpenTask }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <button
        type="button"
        aria-haspopup="dialog"
        data-task-focus={`details:${task.id}`}
        onClick={(event) =>
          onOpenTask(task.id, event.currentTarget)
        }
        className="
          max-w-full cursor-pointer rounded-sm
          text-left wrap-break-word text-sm
          font-semibold text-foreground
          transition-colors hover:text-primary
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-primary
        "
      >
        {task.title}
      </button>

      <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
        <Folder
          size={14}
          className="shrink-0"
          aria-hidden="true"
        />

        <span className="min-w-0 wrap-break-word">
          {task.projectName}
        </span>
      </div>
    </div>
  );
}

// ==========================================
// TASK PRIORITY
// ==========================================

function TaskPriority({ task }) {
  return (
    <Badge
      variant={
        TASK_PRIORITY_CONFIG[task.priority]?.variant ??
        "default"
      }
    >
      {task.priority}
    </Badge>
  );
}

// ==========================================
// TASK STATUS
// ==========================================

function TaskStatus({
  task,
  statusDisabled,
  processingTaskId,
  onStatusChange,
}) {
  if (typeof onStatusChange === "function") {
    return (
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
    );
  }

  return (
    <Badge
      variant={
        TASK_STATUS_CONFIG[task.status]?.variant ??
        "default"
      }
    >
      {task.status}
    </Badge>
  );
}

// ==========================================
// TASK DUE DATE
// ==========================================

function TaskDueDate({
  task,
  deadlineToday,
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
        <CalendarDays
          size={15}
          className="shrink-0"
          aria-hidden="true"
        />

        <span>
          {formatTaskDate(task.dueDate)}
        </span>
      </div>

      <TaskDeadlineBadge
        task={task}
        today={deadlineToday}
        className="max-w-full whitespace-normal"
      />
    </div>
  );
}

// ==========================================
// DESKTOP TABLE ROW
// ==========================================

function TaskTableRow({
  task,
  deadlineToday,
  isManager,
  actionsDisabled,
  statusDisabled,
  processingTaskId,
  onStatusChange,
  onOpenTask,
  onEditTask,
  onManageAssignees,
  onDeleteTask,
}) {
  return (
    <tr onClick={openTaskFromSurface} className="cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-primary-soft focus-within:bg-primary-soft">

      <td className={cellClassName}>
        <TaskName
          task={task}
          onOpenTask={onOpenTask}
        />
      </td>

      <td className={cellClassName}>
        <TaskPriority task={task} />
      </td>

      <td className={cellClassName}>
        <TaskStatus
          task={task}
          statusDisabled={statusDisabled}
          processingTaskId={processingTaskId}
          onStatusChange={onStatusChange}
        />
      </td>

      <td className={cellClassName}>
        <TaskDueDate task={task} deadlineToday={deadlineToday} />
      </td>

      <td className={cellClassName}>
        <TaskAssignees
          assignees={task.assignees}
        />
      </td>

      {isManager && (
        <td className="px-2 py-4 align-middle">
          <TaskActions
            task={task}
            isManager={isManager}
            disabled={actionsDisabled}
            onOpenTask={onOpenTask}
            onEditTask={onEditTask}
            onManageAssignees={onManageAssignees}
            onDeleteTask={onDeleteTask}
          />
        </td>
      )}
    </tr>
  );
}

// ==========================================
// MOBILE TASK ROW
// ==========================================

function MobileTaskRow({
  task,
  deadlineToday,
  isManager,
  actionsDisabled,
  statusDisabled,
  processingTaskId,
  onStatusChange,
  onOpenTask,
  onEditTask,
  onManageAssignees,
  onDeleteTask,
}) {
  return (
    <li onClick={openTaskFromSurface} className="min-w-0 cursor-pointer space-y-3 border-b border-border p-4 last:border-b-0 hover:bg-primary-soft focus-within:bg-primary-soft">

      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <TaskName
            task={task}
            onOpenTask={onOpenTask}
          />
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

      <div className="flex flex-wrap items-center gap-2">
        <TaskPriority task={task} />

        <TaskStatus
          task={task}
          statusDisabled={statusDisabled}
          processingTaskId={processingTaskId}
          onStatusChange={onStatusChange}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TaskDueDate task={task} deadlineToday={deadlineToday} />

        <TaskAssignees
          assignees={task.assignees}
        />
      </div>
    </li>
  );
}

// ==========================================
// TASK LIST
// ==========================================

export default function TaskList({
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
  const title = isManager
    ? "Workspace Tasks"
    : "My Tasks";

  const rowProps = {
    deadlineToday,
    isManager,
    actionsDisabled,
    statusDisabled,
    processingTaskId,
    onStatusChange,
    onOpenTask,
    onEditTask,
    onManageAssignees,
    onDeleteTask,
  };

  const desktopClassName = isManager
    ? "hidden overflow-x-auto @min-[900px]:block"
    : "hidden overflow-x-auto @min-[800px]:block";

  const mobileClassName = isManager
    ? "@min-[900px]:hidden"
    : "@min-[800px]:hidden";

  return (
    <Card className="min-w-0 overflow-hidden">

      {/* List header */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <h2 className="font-semibold text-foreground">
          {title}
        </h2>

        <span className="text-sm text-muted">
          {tasks.length}{" "}
          {tasks.length === 1 ? "task" : "tasks"}
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <ListTodo
            size={28}
            className="text-muted"
            aria-hidden="true"
          />

          <p className="text-sm text-muted">
            No tasks to display.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}

          <div className={desktopClassName}>
            <table
              aria-label={title}
              className="w-full table-fixed border-collapse"
            >
              <colgroup>
                <col
                  style={{
                    width: isManager
                      ? "26%"
                      : "32%",
                  }}
                />

                <col style={{ width: "12%" }} />
                <col style={{ width: "23%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "16%" }} />

                {isManager && (
                  <col style={{ width: "6%" }} />
                )}
              </colgroup>

              <thead className="bg-neutral-soft">
                <tr>
                  {columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className={headerClassName}
                    >
                      {column}
                    </th>
                  ))}

                  {isManager && (
                    <th
                      scope="col"
                      className="px-2 py-3 text-center text-xs font-semibold text-muted"
                    >
                      <span className="sr-only">
                        Actions
                      </span>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {tasks.map((task) => (
                  <TaskTableRow
                    key={task.id}
                    task={task}
                    {...rowProps}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact mobile list */}

          <ul
            aria-label={title}
            className={mobileClassName}
          >
            {tasks.map((task) => (
              <MobileTaskRow
                key={task.id}
                task={task}
                {...rowProps}
              />
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
