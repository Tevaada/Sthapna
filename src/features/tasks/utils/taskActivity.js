import {
  TASK_ACTIVITY_TYPE,
} from "../constants/taskActivityConstants";

import {
  isValidTaskActivity,
} from "./taskActivityValidation";

export function createTaskActivity({
  task,
  actorId,
  type,
  changes = [],
  createdAt = new Date().toISOString(),
}) {
  const activity = {
    id: crypto.randomUUID(),
    workspaceId: task.workspaceId,
    projectId: task.projectId,
    taskId: task.id,
    actorId,
    type,
    changes: changes.map((change) => ({ ...change })),
    createdAt,
  };

  if (!isValidTaskActivity(activity)) {
    throw new Error("Invalid task activity.");
  }

  return activity;
}

export function createTaskUpdateActivities({
  previousTask,
  updatedTask,
  actorId,
}) {
  const activities = [];

  function recordChanges(type, fields) {
    const changes = fields
      .filter(
        (field) =>
          previousTask[field] !== updatedTask[field]
      )
      .map((field) => ({
        field,
        previousValue: previousTask[field],
        newValue: updatedTask[field],
      }));

    if (changes.length === 0) return;

    activities.push(
      createTaskActivity({
        task: updatedTask,
        actorId,
        type,
        changes,
        createdAt: updatedTask.updatedAt,
      })
    );
  }

  recordChanges(TASK_ACTIVITY_TYPE.UPDATED, [
    "title",
    "description",
    "startDate",
  ]);

  recordChanges(
    TASK_ACTIVITY_TYPE.STATUS_CHANGED,
    ["status"]
  );

  recordChanges(
    TASK_ACTIVITY_TYPE.PRIORITY_CHANGED,
    ["priority"]
  );

  recordChanges(
    TASK_ACTIVITY_TYPE.DEADLINE_CHANGED,
    ["dueDate"]
  );

  return activities;
}

export function appendTaskActivities(
  taskData,
  activities
) {
  return {
    ...taskData,
    taskActivities: [
      ...taskData.taskActivities,
      ...activities,
    ],
  };
}

export function removeTaskActivities(
  taskData,
  taskId
) {
  return {
    ...taskData,
    taskActivities: taskData.taskActivities.filter(
      (activity) => activity.taskId !== taskId
    ),
  };
}