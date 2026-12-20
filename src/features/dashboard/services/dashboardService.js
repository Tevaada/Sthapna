import {
  getTasksByWorkspaceId,
  getActivitiesByWorkspaceId,
} from "../data/mockDashboardData";

import {
  isWorkspaceOwner,
} from "@/features/workspaces/utils/workspacePermissions";

import {
  PROJECT_STATUS,
} from "@/features/projects/constants/projectConstants";

import {
  getWorkspaceProjectsSnapshot,
  getWorkspaceProjects,
} from "@/features/projects/services/persistentProjectService";

// Check dashboard management permission.

export function canManageDashboard(user, membership) {
  return Boolean(
    user?.role === "teacher" &&
    membership?.userId === user.id &&
    isWorkspaceOwner(membership)
  );
}

// Normalize project progress.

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

// Calculate project statistics.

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
              total + normalizeProgress(
                project.progress
              ),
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

// Calculate task statistics.

function calculateTaskSummary(tasks) {
  const completed = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const inProgress = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const pending = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const active = inProgress + pending;

  const completionRate =
    tasks.length > 0
      ? Math.round(
          (completed / tasks.length) * 100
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

// Retrieve tasks belonging to visible projects.

function getVisibleTasks(
  workspaceId,
  user,
  isManager,
  visibleProjectIds
) {
  const workspaceTasks =
    getTasksByWorkspaceId(workspaceId);

  return workspaceTasks.filter((task) => {
    // Exclude tasks belonging to deleted
    // or inaccessible projects.

    if (!visibleProjectIds.has(task.projectId)) {
      return false;
    }

    // Workspace managers can view all valid tasks.

    if (isManager) {
      return true;
    }

    // Regular members can view their assigned tasks.

    return (
      task.assigneeIds?.includes(user.id) ??
      false
    );
  });
}

// Retrieve activities visible to the current user.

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
      // deleted or inaccessible projects.

      if (
        activity.projectId != null &&
        !visibleProjectIds.has(activity.projectId)
      ) {
        return false;
      }

      // Workspace managers can view all valid activities.

      if (isManager) {
        return true;
      }

      // Activities directly related to the user.

      const isRelatedToUser =
        activity.actorId === user.id ||
        activity.relatedUserIds?.includes(user.id);

      if (isRelatedToUser) {
        return true;
      }

      // Project-level activities for assigned projects.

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

  // Sort newest activities first.

  return [...activities].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime()
  );
}

// Build dashboard data.

function buildDashboardData({ workspace, membership, projects }, user) {
  const isManager = canManageDashboard(
    user,
    membership
  );

  // Identify accessible project IDs.

  const visibleProjectIds = new Set(
    projects.map((project) => project.id)
  );

  // Retrieve visible tasks.

  const tasks = getVisibleTasks(
    workspace.id,
    user,
    isManager,
    visibleProjectIds
  );

  // Retrieve visible activities.

  const activities = getVisibleActivities(
    workspace.id,
    user,
    isManager,
    visibleProjectIds
  );

  // Calculate summaries.

  const projectSummary =
    calculateProjectSummary(projects);

  const taskSummary =
    calculateTaskSummary(tasks);

  // Return dashboard data.

  return {
    workspaceId: workspace.id,

    isManager,

    statistics: {
      totalProjects: projectSummary.total,

      activeTasks: taskSummary.active,

      teamMembers: workspace.members ?? 0,

      completedProjects: projectSummary.completed,

      completedTasks: taskSummary.completed,

      totalTasks: taskSummary.total,
    },

    projectSummary,

    taskSummary,

    projects,

    tasks,

    activities,
  };
}

// Only the workspace identity is accepted from the caller. Permissions,
// membership counts and projects are retrieved from the authenticated snapshot.
export function getDashboardData(workspace, user) {
  if (!workspace?.id || !user) return null;

  return buildDashboardData(
    getWorkspaceProjectsSnapshot(user, workspace.id),
    user
  );
}

export async function getDashboardDataAsync(workspace, user) {
  if (!workspace?.id || !user) return null;

  return buildDashboardData(
    await getWorkspaceProjects(user, workspace.id),
    user
  );
}
