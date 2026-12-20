import {
  getDashboardData,
} from "@/features/dashboard/services/dashboardService";

// Retrieve current workspace statistics.

export function getWorkspaceStatistics(
  user,
  workspaceId
) {
  if (!user?.id || !workspaceId) {
    throw new Error(
      "Workspace statistics are unavailable."
    );
  }

  const dashboard = getDashboardData({ id: workspaceId }, user);

  if (!dashboard) {
    throw new Error(
      "Unable to calculate workspace statistics."
    );
  }

  return {
    members:
      dashboard.statistics.teamMembers,

    totalProjects:
      dashboard.statistics.totalProjects,

    activeTasks:
      dashboard.statistics.activeTasks,
  };
}
