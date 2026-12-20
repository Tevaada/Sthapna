"use client";

import Link from "next/link";

import WorkspaceInviteCode from "./WorkspaceInviteCode";

import {
  canInviteMembers,
} from "../utils/workspacePermissions";

import {
  Layers,
  Users,
  FolderKanban,
  ListTodo,
  ArrowRight,
  RefreshCw,
  CircleAlert,
} from "lucide-react";

import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";

import useWorkspaceStatistics from "../hooks/useWorkspaceStatistics";

export default function WorkspaceCard({
  workspace,
  membership,
}) {
  const isOwner =
    membership.role === "owner";

  const {
    statistics,
    isLoading,
    error,
    refreshStatistics,
  } = useWorkspaceStatistics(
    workspace.id
  );

  // Use current calculated statistics
  // instead of stored project and task counts.

  const stats = [
    {
      label: "Members",

      value:
        statistics?.members ??
        workspace.members,

      icon: Users,
    },
    {
      label: "Projects",

      value:
        statistics?.totalProjects ?? null,

      icon: FolderKanban,
    },
    {
      label: "Active Tasks",

      value:
        statistics?.activeTasks ?? null,

      icon: ListTodo,
    },
  ];

  return (
    <Card
      className="
        flex h-full flex-col p-5
        transition-shadow hover:shadow-md
        sm:p-6
      "
    >
      {/* Workspace icon and role */}

      <div className="flex items-center justify-between gap-3">
        <div
          className="
            flex h-12 w-12 shrink-0
            items-center justify-center
            rounded-xl bg-primary-soft text-primary
          "
        >
          <Layers
            size={24}
            aria-hidden="true"
          />
        </div>

        <Badge
          variant={
            isOwner ? "primary" : "outline"
          }
        >
          {isOwner ? "Owner" : "Member"}
        </Badge>
      </div>

      {/* Workspace information */}

      <div className="mt-5 flex-1">
        <h2 className="wrap-break-word text-lg font-semibold text-foreground">
          {workspace.name}
        </h2>

        <p className="mt-2 wrap-break-word text-sm leading-relaxed text-muted">
          {workspace.description ||
            "No description provided."}
        </p>
      </div>

      <div className="my-5 border-t border-border" />

      {/* Dynamic workspace statistics */}

      <div
        className="grid grid-cols-3 gap-2"
        aria-busy={isLoading}
      >
        {stats.map(
          ({
            label,
            value,
            icon: Icon,
          }) => (
            <div
              key={label}
              className="min-w-0"
            >
              <Icon
                size={16}
                className="mb-2 text-muted"
                aria-hidden="true"
              />

              {isLoading ? (
                <div
                  className="
                    h-7 w-10 animate-pulse
                    rounded bg-neutral-soft
                  "
                  aria-label={`Loading ${label}`}
                />
              ) : (
                <p className="text-xl font-semibold text-foreground">
                  {value ?? "—"}
                </p>
              )}

              <p className="mt-1 text-xs text-muted">
                {label}
              </p>
            </div>
          )
        )}
      </div>

      {/* Statistics error */}

      {error && (
        <div
          role="alert"
          className="
            mt-4 space-y-2 rounded-md
            border border-danger/20
            bg-danger-soft p-3
          "
        >
          <div className="flex items-start gap-2 text-xs text-danger">
            <CircleAlert
              size={16}
              className="shrink-0"
              aria-hidden="true"
            />

            <p>
              Unable to load workspace statistics.
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            icon={RefreshCw}
            onClick={refreshStatistics}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Owner invitation code */}

      {canInviteMembers(membership) && (
        <WorkspaceInviteCode
          inviteCode={workspace.inviteCode}
        />
      )}

      {/* Workspace navigation */}

      <Link
        href={`/workspaces/${workspace.id}/dashboard`}
        className="
          mt-6 flex items-center justify-between
          rounded-lg bg-neutral-soft px-4 py-3
          text-sm font-medium text-foreground
          transition-colors
          hover:bg-primary-soft hover:text-primary
        "
      >
        Open Workspace

        <ArrowRight
          size={16}
          aria-hidden="true"
        />
      </Link>
    </Card>
  );
}