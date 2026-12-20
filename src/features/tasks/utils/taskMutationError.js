export function taskMutationError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

export function getTaskEditVersion(task) {
  if (!task) return null;

  return JSON.stringify([
    task.id, task.projectId, task.updatedAt, task.title, task.description,
    task.status, task.priority, task.startDate ?? null, task.dueDate ?? null,
  ]);
}
