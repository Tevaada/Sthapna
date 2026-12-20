import {
  getDashboardData,
  getConfirmedDashboardData,
} from "@/features/dashboard/services/dashboardService";

// ==========================================
// VALIDATE INPUT
// ==========================================

function validateStatisticsAccess(
  user,
  workspaceId
) {
  if (!user?.id || !workspaceId) {
    throw new Error(
      "Workspace statistics are unavailable."
    );
  }
}

// ==========================================
// FORMAT WORKSPACE STATISTICS
// ==========================================

function formatWorkspaceStatistics(
  dashboard
) {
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

// ==========================================
// SYNCHRONOUS WORKSPACE STATISTICS
// ==========================================

export function getWorkspaceStatistics(
  user,
  workspaceId
) {
  validateStatisticsAccess(
    user,
    workspaceId
  );

  const dashboard = getDashboardData(
    { id: workspaceId },
    user
  );

  return formatWorkspaceStatistics(
    dashboard
  );
}

// ==========================================
// CONFIRMED WORKSPACE STATISTICS
// ==========================================

export async function getWorkspaceStatisticsAsync(
  user,
  workspaceId
) {
  validateStatisticsAccess(
    user,
    workspaceId
  );

  const dashboard =
    await getConfirmedDashboardData(
      { id: workspaceId },
      user
    );

  return formatWorkspaceStatistics(
    dashboard
  );
}