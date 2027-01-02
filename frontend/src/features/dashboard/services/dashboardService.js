import {
  getActivitiesByWorkspaceId,
} from "../data/mockDashboardData";

import {
  isWorkspaceOwner,
} from "@/features/workspaces/utils/workspacePermissions";

import {
  PROJECT_STATUS,
} from "@/features/projects/constants/projectConstants";

import {
  TASK_STATUS,
} from "@/features/tasks/constants/taskConstants";

import {
  getWorkspaceProjectsSnapshot,
  getWorkspaceProjects,
} from "@/features/projects/services/persistentProjectService";

import {
  getWorkspaceTasksSnapshot,
} from "@/features/tasks/services/taskService";

import {
  withWorkspaceProjectReadLock,
} from "@/features/projects/storage/projectStorage";

// ==========================================
// DASHBOARD PERMISSIONS
// ==========================================

export function canManageDashboard(
  user,
  membership
) {
  return Boolean(
    user?.role === "teacher" &&
    membership?.userId === user.id &&
    isWorkspaceOwner(membership)
  );
}

// ==========================================
// NORMALIZE PROJECT PROGRESS
// ==========================================

function normalizeProgress(value) {
  const progress = Number(value ?? 0);

  if (!Number.isFinite(progress)) {
    return 0;
  }

  return Math.min(
    100,
    Math.max(0, progress)
  );
}

// ==========================================
// PROJECT STATISTICS
// ==========================================

function calculateProjectSummary(projects) {
  const completed = projects.filter(
    (project) =>
      project.status === PROJECT_STATUS.COMPLETED
  ).length;

  const inProgress = projects.filter(
    (project) =>
      project.status === PROJECT_STATUS.IN_PROGRESS
  ).length;

  const pending = projects.filter(
    (project) =>
      project.status === PROJECT_STATUS.PENDING
  ).length;

  const averageProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce(
            (total, project) =>
              total +
              normalizeProgress(project.progress),
            0
          ) / projects.length
        )
      : 0;

  return {
    total: projects.length,
    completed,
    inProgress,
    pending,
    averageProgress,
  };
}

// ==========================================
// TASK STATISTICS
// ==========================================

function calculateTaskSummary(tasks) {
  const completed = tasks.filter(
    (task) =>
      task.status === TASK_STATUS.COMPLETED
  ).length;

  const inProgress = tasks.filter(
    (task) =>
      task.status === TASK_STATUS.IN_PROGRESS
  ).length;

  const pending = tasks.filter(
    (task) =>
      task.status === TASK_STATUS.PENDING
  ).length;

  const active = inProgress + pending;

  const completionRate =
    tasks.length > 0
      ? Math.floor(
          (completed * 100) / tasks.length
        )
      : 0;

  return {
    total: tasks.length,
    completed,
    inProgress,
    pending,
    active,
    completionRate,
  };
}

// ==========================================
// VISIBLE PERSISTENT TASKS
// ==========================================

function getVisibleTasks(
  workspaceId,
  user,
  visibleProjectIds
) {
  // The task service already validates workspace
  // membership, project access and assignments.

  const { tasks } = getWorkspaceTasksSnapshot(
    user,
    workspaceId
  );

  return tasks.filter(
    (task) =>
      task.workspaceId === workspaceId &&
      visibleProjectIds.has(task.projectId)
  );
}

// ==========================================
// VISIBLE ACTIVITIES
// ==========================================

function getVisibleActivities(
  workspaceId,
  user,
  isManager,
  visibleProjectIds
) {
  const workspaceActivities =
    getActivitiesByWorkspaceId(workspaceId);

  const activities = workspaceActivities.filter(
    (activity) => {
      // Exclude activities associated with
      // unavailable projects.

      if (
        activity.projectId != null &&
        !visibleProjectIds.has(activity.projectId)
      ) {
        return false;
      }

      // Workspace managers can view activities
      // related to their accessible projects.

      if (isManager) {
        return true;
      }

      const isRelatedToUser =
        activity.actorId === user.id ||
        activity.relatedUserIds?.includes(user.id);

      if (isRelatedToUser) {
        return true;
      }

      const isProjectActivity = [
        "project_created",
        "project_updated",
      ].includes(activity.type);

      return (
        isProjectActivity &&
        visibleProjectIds.has(activity.projectId)
      );
    }
  );

  return [...activities].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime()
  );
}

// ==========================================
// BUILD DASHBOARD DATA
// ==========================================

function buildDashboardData(
  { workspace, membership, projects },
  user
) {
  const isManager = canManageDashboard(
    user,
    membership
  );

  const visibleProjectIds = new Set(
    projects.map(
      (project) => project.id
    )
  );

  // Retrieve persistent and authorized tasks.

  const tasks = getVisibleTasks(
    workspace.id,
    user,
    visibleProjectIds
  );

  // Retrieve visible activities.

  const activities = getVisibleActivities(
    workspace.id,
    user,
    isManager,
    visibleProjectIds
  );

  // Calculate statistics.

  const projectSummary =
    calculateProjectSummary(projects);

  const taskSummary =
    calculateTaskSummary(tasks);

  return {
    workspaceId: workspace.id,

    isManager,

    statistics: {
      totalProjects:
        projectSummary.total,

      activeTasks:
        taskSummary.active,

      teamMembers:
        workspace.members ?? 0,

      completedProjects:
        projectSummary.completed,

      completedTasks:
        taskSummary.completed,

      totalTasks:
        taskSummary.total,
    },

    projectSummary,

    taskSummary,

    projects,

    tasks,

    activities,
  };
}

// ==========================================
// SYNCHRONOUS DASHBOARD SNAPSHOT
// ==========================================

export function getDashboardData(
  workspace,
  user
) {
  if (!workspace?.id || !user) {
    return null;
  }

  const snapshot =
    getWorkspaceProjectsSnapshot(
      user,
      workspace.id
    );

  return buildDashboardData(
    snapshot,
    user
  );
}

// ==========================================
// CONFIRMED DASHBOARD SNAPSHOT
// ==========================================

export async function getConfirmedDashboardData(
  workspace,
  user
) {
  if (!workspace?.id || !user) {
    return null;
  }

  return withWorkspaceProjectReadLock(() =>
    getDashboardData(
      workspace,
      user
    )
  );
}

// ==========================================
// ASYNCHRONOUS DASHBOARD RETRIEVAL
// ==========================================

export async function getDashboardDataAsync(
  workspace,
  user
) {
  if (!workspace?.id || !user) {
    return null;
  }

  // Preserve existing project initialization
  // and retrieval behavior.

  await getWorkspaceProjects(
    user,
    workspace.id
  );

  // Retrieve project and task information
  // inside one coordinated read.

  return getConfirmedDashboardData(
    workspace,
    user
  );
}
