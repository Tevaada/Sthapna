import { TASK_STATUS_OPTIONS } from "../constants/taskConstants";

import TaskColumn from "./TaskColumn";

function groupTasksByStatus(tasks) {
  const groups = Object.fromEntries(
    TASK_STATUS_OPTIONS.map((option) => [
      option.value,
      [],
    ])
  );

  for (const task of tasks) {
    if (Object.hasOwn(groups, task.status)) {
      groups[task.status].push(task);
    }
  }

  return groups;
}

export default function TaskBoard({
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
  const groupedTasks = groupTasksByStatus(tasks);

  return (
    <section
      aria-label="Task Kanban board"
      className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[960px]:grid-cols-3"
    >
      {TASK_STATUS_OPTIONS.map((option) => (
        <TaskColumn
          deadlineToday={deadlineToday}
          key={option.value}
          status={option.value}
          title={option.label}
          tasks={groupedTasks[option.value]}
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
      ))}
    </section>
  );
}