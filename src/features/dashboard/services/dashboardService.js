import { getProjectsByWorkspaceId } from "@/data/projects";

import {
  getTasksByWorkspaceId,
  getActivitiesByWorkspaceId,
} from "../data/mockDashboardData";

import {
  canAccessWorkspace,
  isWorkspaceOwner,
} from "@/features/workspaces/utils/workspacePermissions";

export function canManageDashboard(user, membership) {
  return Boolean(
    user?.role === "teacher" &&
    membership?.userId === user.id &&
    isWorkspaceOwner(membership)
  );
}

export function getDashboardData(
  workspace,
  user,
  membership
) {
  if (
    !workspace ||
    !user ||
    !canAccessWorkspace(membership) ||
    membership.userId !== user.id ||
    membership.workspaceId !== workspace.id
  ) {
    return null;
  }

  const isManager = canManageDashboard(
    user,
    membership
  );

  const workspaceProjects =
    getProjectsByWorkspaceId(workspace.id);

  const workspaceTasks =
    getTasksByWorkspaceId(workspace.id);

  const workspaceActivities =
    getActivitiesByWorkspaceId(workspace.id);

  // Filter tasks according to user responsibility.

  const tasks = isManager
    ? workspaceTasks
    : workspaceTasks.filter((task) =>
        task.assigneeIds?.includes(user.id)
      );

  // Identify assigned projects.

  const assignedProjectIds = new Set(
    tasks.map((task) => task.projectId)
  );

  const projects = isManager
    ? workspaceProjects
    : workspaceProjects.filter((project) =>
        assignedProjectIds.has(project.id)
      );

  // Filter activities according to user responsibility.

  const visibleActivities = isManager
    ? workspaceActivities
    : workspaceActivities.filter(
        (activity) =>
          activity.actorId === user.id ||
          activity.relatedUserIds?.includes(user.id) ||
          (
            ["project_created", "project_updated"].includes(
              activity.type
            ) &&
            assignedProjectIds.has(activity.projectId)
          )
      );

  // Sort newest activities first.

  const activities = [...visibleActivities].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime()
  );

  // Project statistics.

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const inProgressProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const pendingProjects = projects.filter(
    (project) => project.status === "Pending"
  ).length;

  const averageProgress =
    projects.length > 0
      ? Math.round(
          projects.reduce(
            (total, project) => {
              const progress = Number(project.progress ?? 0);
              return total + (Number.isFinite(progress)
                ? Math.min(100, Math.max(0, progress))
                : 0);
            },
            0
          ) / projects.length
        )
      : 0;

  // Task statistics.

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const activeTasks =
    inProgressTasks + pendingTasks;

  const completionRate =
    tasks.length > 0
      ? Math.round(
          (completedTasks / tasks.length) * 100
        )
      : 0;

  return {
    workspaceId: workspace.id,

    isManager,

    statistics: {
      totalProjects: projects.length,
      activeTasks,
      teamMembers: workspace.members ?? 0,
      completedProjects,
      completedTasks,
      totalTasks: tasks.length,
    },

    projectSummary: {
      total: projects.length,
      completed: completedProjects,
      inProgress: inProgressProjects,
      pending: pendingProjects,
      averageProgress,
    },

    taskSummary: {
      total: tasks.length,
      completed: completedTasks,
      inProgress: inProgressTasks,
      pending: pendingTasks,
      active: activeTasks,
      completionRate,
    },

    projects,
    tasks,
    activities,
  };
}
