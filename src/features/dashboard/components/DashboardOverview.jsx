"use client";

import {
  LoaderCircle,
  CircleAlert,
  RefreshCw,
} from "lucide-react";

import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/ui/PageHeader";

import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

import { useAuth } from "@/features/auth/context/AuthProvider";

import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";

import { useProjects } from "@/features/projects/context/ProjectProvider";
import useTaskDeadlineDate from "@/features/tasks/hooks/useTaskDeadlineDate";

import {
  canManageDashboard,
} from "../services/dashboardService";

import TeacherDashboard from "./TeacherDashboard";
import StudentDashboard from "./StudentDashboard";

export default function DashboardOverview({
  workspaceId,
}) {
  const { user } = useAuth();
  const deadlineToday = useTaskDeadlineDate();

  const { getWorkspaceById } = useWorkspaces();

  const {
    workspaceId: projectWorkspaceId,
    dashboard,
    isLoading,
    error,
    refreshProjects,
  } = useProjects();

  // Retrieve current workspace information.

  const result = getWorkspaceById(workspaceId);

  if (
    !user ||
    !result ||
    projectWorkspaceId !== workspaceId
  ) {
    return null;
  }

  const { workspace, membership } = result;

  // Determine the dashboard role.

  const isManager = canManageDashboard(
    user,
    membership
  );

  // Retrieve the user's first name.

  const firstName =
    user.fullName?.trim().split(/\s+/)[0] ||
    "there";

  const description = isManager
    ? `Monitor and manage ${workspace.name}.`
    : `Track your tasks and projects in ${workspace.name}.`;

  return (
    <PageContainer>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={description}
      />

      {/* Loading state */}

      {isLoading ? (
        <Card className="p-card">
          <div
            role="status"
            className="flex min-h-60 flex-col items-center justify-center gap-3"
          >
            <LoaderCircle
              size={32}
              className="animate-spin text-primary"
              aria-hidden="true"
            />

            <h3 className="font-medium text-foreground">
              Loading dashboard
            </h3>

            <p className="text-center text-sm text-muted">
              Retrieving your projects and workspace information...
            </p>
          </div>
        </Card>
      ) : error ? (
        /* Error state */

        <Card className="p-card">
          <div
            role="alert"
            className="flex min-h-60 flex-col items-center justify-center gap-3 text-center"
          >
            <CircleAlert
              size={32}
              className="text-danger"
              aria-hidden="true"
            />

            <h3 className="font-semibold text-foreground">
              Unable to load dashboard
            </h3>

            <p className="max-w-md break-words text-sm text-muted">
              {error}
            </p>

            <Button
              variant="outline"
              icon={RefreshCw}
              onClick={refreshProjects}
            >
              Try Again
            </Button>
          </div>
        </Card>
      ) : !dashboard ? (
        /* Access unavailable */

        <Card className="p-card">
          <div
            role="alert"
            className="flex min-h-60 flex-col items-center justify-center gap-3 text-center"
          >
            <CircleAlert
              size={32}
              className="text-muted"
              aria-hidden="true"
            />

            <h3 className="font-semibold text-foreground">
              Dashboard unavailable
            </h3>

            <p className="text-sm text-muted">
              Your dashboard information is currently unavailable.
            </p>
          </div>
        </Card>
      ) : dashboard.isManager ? (
        /* Teacher dashboard */

        <TeacherDashboard
          dashboard={dashboard}
          deadlineToday={deadlineToday}
        />
      ) : (
        /* Student dashboard */

        <StudentDashboard
          dashboard={dashboard}
          deadlineToday={deadlineToday}
        />
      )}
    </PageContainer>
  );
}
