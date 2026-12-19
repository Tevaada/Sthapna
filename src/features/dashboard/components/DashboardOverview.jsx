"use client";

import PageContainer from "@/components/layout/PageContainer";

import PageHeader from "@/components/ui/PageHeader";

import { useAuth } from "@/features/auth/context/AuthProvider";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import { getDashboardData } from "../services/dashboardService";

import TeacherDashboard from "./TeacherDashboard";

import StudentDashboard from "./StudentDashboard";

export default function DashboardOverview({
  workspaceId,
}) {
  const { user } = useAuth();

  const { getWorkspaceById } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  if (!user || !result) {
    return null;
  }

  const { workspace, membership } = result;

  const dashboard = getDashboardData(
    workspace,
    user,
    membership
  );

  if (!dashboard) {
    return null;
  }

  const firstName =
    user.fullName?.trim().split(/\s+/)[0] ||
    "there";

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={
          dashboard.isManager
            ? `Monitor and manage ${workspace.name}.`
            : `Track your tasks and projects in ${workspace.name}.`
        }
      />

      {dashboard.isManager ? (
        <TeacherDashboard
          dashboard={dashboard}
        />
      ) : (
        <StudentDashboard
          dashboard={dashboard}
        />
      )}
    </PageContainer>
  );
}