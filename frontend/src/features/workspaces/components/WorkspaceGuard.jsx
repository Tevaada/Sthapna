"use client";

import Link from "next/link";

import {
  LoaderCircle,
  ShieldAlert,
  CircleAlert,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

import Button from "@/components/ui/Button";

import WorkspaceShell from "@/components/layout/WorkspaceShell";

import { useWorkspaces } from "../context/WorkspaceProvider";

import { canAccessWorkspace } from "../utils/workspacePermissions";

export default function WorkspaceGuard({
  workspaceId,
  children,
}) {
  const {
    isLoading,
    error,
    getWorkspaceById,
    refreshWorkspaces,
  } = useWorkspaces();

  const result = getWorkspaceById(workspaceId);

  // Loading state.

  if (isLoading && !result) {
    return (
      <div
        role="status"
        className="
          flex min-h-dvh flex-col
          items-center justify-center gap-4
          bg-background
        "
      >
        <LoaderCircle
          size={32}
          className="animate-spin text-primary"
          aria-hidden="true"
        />

        <p className="text-sm text-muted">
          Loading workspace...
        </p>
      </div>
    );
  }

  // Error state.

  if (error && !result) {
    return (
      <div
        role="alert"
        className="
          flex min-h-dvh flex-col
          items-center justify-center
          bg-background px-6 text-center
        "
      >
        <div
          className="
            flex h-16 w-16 items-center
            justify-center rounded-xl
            bg-danger-soft text-danger
          "
        >
          <CircleAlert
            size={32}
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-6 text-2xl font-semibold">
          Unable to load workspace
        </h1>

        <p className="mt-2 max-w-md text-sm text-muted">
          {error}
        </p>

        <Button
          icon={RefreshCw}
          className="mt-6"
          onClick={refreshWorkspaces}
        >
          Try Again
        </Button>

        <Link
          href="/workspaces"
          className="mt-4 text-sm font-medium text-primary"
        >
          Back to My Workspaces
        </Link>
      </div>
    );
  }

  // Workspace access control.

  if (
    !result ||
    !canAccessWorkspace(result.membership)
  ) {
    return (
      <div
        className="
          flex min-h-dvh flex-col
          items-center justify-center
          bg-background px-6 text-center
        "
      >
        <div
          className="
            flex h-16 w-16 items-center
            justify-center rounded-xl
            bg-warning-soft text-warning
          "
        >
          <ShieldAlert
            size={32}
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-6 text-2xl font-semibold">
          Workspace Unavailable
        </h1>

        <p className="mt-2 max-w-md text-sm text-muted">
          This workspace does not exist, or you do not
          have permission to access it.
        </p>

        <Link
          href="/workspaces"
          className="
            mt-6 inline-flex items-center gap-2
            rounded-lg bg-primary px-4 py-3
            text-sm font-medium text-white
            hover:bg-primary-hover
          "
        >
          <ArrowLeft
            size={16}
            aria-hidden="true"
          />

          Back to My Workspaces
        </Link>
      </div>
    );
  }

  // Authorized workspace.

  return (
    <WorkspaceShell
      key={workspaceId}
      workspace={result.workspace}
    >
      {error && (
        <div
          role="alert"
          className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/20 bg-warning-soft p-4 text-sm text-warning"
        >
          <div>
            <p className="font-semibold">Unable to refresh workspace</p>
            <p className="mt-1">{error}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={refreshWorkspaces}
          >
            Try Again
          </Button>
        </div>
      )}
      {children}
    </WorkspaceShell>
  );
}
