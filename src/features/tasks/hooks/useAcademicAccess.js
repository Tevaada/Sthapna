"use client";

import { useAuth } from "@/features/auth/context/AuthProvider";
import { useWorkspaces } from "@/features/workspaces/context/WorkspaceProvider";
import { canManageTasks } from "../utils/taskPermissions";

export default function useAcademicAccess(workspaceId) {
  const { user } = useAuth();
  const { getWorkspaceById } = useWorkspaces();
  const result = workspaceId ? getWorkspaceById(workspaceId) : null;
  return {
    canAccessAssignments: Boolean(user && result?.membership?.userId === user.id &&
      result.membership.role === "member"),
    canAccessReviews: Boolean(user && result?.workspace.ownerId === user.id &&
      canManageTasks(user, result.membership, workspaceId)),
  };
}
