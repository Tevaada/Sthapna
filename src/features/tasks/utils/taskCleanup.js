import {
  getTaskData,
  saveTaskData,
} from "../storage/taskStorage";

import {
  TASK_ACTIVITY_TYPE,
} from "../constants/taskActivityConstants";

import {
  createTaskActivity,
} from "./taskActivity";

// Must be called inside the existing coordinated write lock.

export function removeWorkspaceTasks(workspaceId) {
  const data = getTaskData();

  const taskIds = new Set(
    data.tasks
      .filter(
        (task) => task.workspaceId === workspaceId
      )
      .map((task) => task.id)
  );

  if (taskIds.size === 0) {
    return { removedCount: 0 };
  }

  saveTaskData({
    ...data,

    tasks: data.tasks.filter(
      (task) => !taskIds.has(task.id)
    ),

    taskAssignments: data.taskAssignments.filter(
      (assignment) =>
        !taskIds.has(assignment.taskId)
    ),

    taskActivities: data.taskActivities.filter(
      (activity) =>
        !taskIds.has(activity.taskId)
    ),

    taskSubmissions: data.taskSubmissions.filter(
      (submission) =>
        !taskIds.has(submission.taskId)
    ),

    taskReviews: data.taskReviews.filter(
      (review) => !taskIds.has(review.taskId)
    ),
  });

  return {
    removedCount: taskIds.size,
  };
}

export function removeMemberTaskAssignments({
  workspaceId,
  projectId,
  userId,
  actorId,
}) {
  const data = getTaskData();

  const tasksById = new Map(
    data.tasks
      .filter(
        (task) =>
          task.workspaceId === workspaceId &&
          (
            projectId === undefined ||
            task.projectId === projectId
          )
      )
      .map((task) => [task.id, task])
  );

  const removedAssignments =
    data.taskAssignments.filter(
      (assignment) =>
        assignment.userId === userId &&
        tasksById.has(assignment.taskId)
    );

  if (removedAssignments.length === 0) {
    return { removedCount: 0 };
  }

  const removedIds = new Set(
    removedAssignments.map(
      (assignment) => assignment.id
    )
  );

  const timestamp = new Date().toISOString();

  const activities = removedAssignments.map(
    (assignment) =>
      createTaskActivity({
        task: tasksById.get(assignment.taskId),
        actorId,
        type: TASK_ACTIVITY_TYPE.ASSIGNEE_REMOVED,
        createdAt: timestamp,
        changes: [
          {
            field: "assigneeId",
            previousValue: userId,
            newValue: null,
          },
        ],
      })
  );

  saveTaskData({
    ...data,

    taskAssignments: data.taskAssignments.filter(
      (assignment) =>
        !removedIds.has(assignment.id)
    ),

    taskActivities: [
      ...data.taskActivities,
      ...activities,
    ],
  });

  return {
    removedCount: removedAssignments.length,
  };
}
