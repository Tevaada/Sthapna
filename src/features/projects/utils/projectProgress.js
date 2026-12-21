import {
  TASK_STATUS,
} from "@/features/tasks/constants/taskConstants";

// Calculate progress using the complete collection
// of tasks belonging to a project.

export function calculateProjectProgress(
  projectId,
  tasks = []
) {
  const projectTasks = tasks.filter(
    (task) => task.projectId === projectId
  );

  const total = projectTasks.length;

  const completed = projectTasks.filter(
    (task) =>
      task.status === TASK_STATUS.COMPLETED
  ).length;

  const inProgress = projectTasks.filter(
    (task) =>
      task.status === TASK_STATUS.IN_PROGRESS
  ).length;

  const pending = projectTasks.filter(
    (task) =>
      task.status === TASK_STATUS.PENDING
  ).length;

  const progress =
    total > 0
      ? Math.floor((completed * 100) / total)
      : 0;

  return {
    total,
    completed,
    inProgress,
    pending,
    progress,
  };
}
